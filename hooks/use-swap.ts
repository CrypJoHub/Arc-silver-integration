'use client'

import { useState, useCallback, useRef } from 'react'
import type { SwapTransaction } from '@/lib/types'
import { ARC_TESTNET, CONTRACT_ADDRESSES } from '@/lib/contracts'

// EVM Provider type for transactions
export type EVMProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  selectedAddress?: string | null
}

// Get MetaMask provider
const getEVMProvider = (): EVMProvider | null => {
  if (typeof window !== 'undefined') {
    return (window as unknown as { ethereum?: EVMProvider }).ethereum || null
  }
  return null
}

// USDC has 18 decimals as native currency on Arc (like ETH)
const USDC_DECIMALS = 18

// AGRC (ArcSilver) has 18 decimals (standard ERC20)
const AGRC_DECIMALS = 18

// SilverSwap contract address - deployed on Arc Testnet
const SWAP_CONTRACT = CONTRACT_ADDRESSES.silverSwap
const AGRC_CONTRACT = CONTRACT_ADDRESSES.arcSilver

// Function selectors for SilverSwap contract (keccak256 first 4 bytes)
// swapUsdcForSilver(uint256,uint256) - keccak256("swapUsdcForSilver(uint256,uint256)") = 0x8a1c4e0d
const SWAP_USDC_FOR_SILVER_SELECTOR = '0x8a1c4e0d'
// swapSilverForUsdc(uint256,uint256) - keccak256("swapSilverForUsdc(uint256,uint256)") = 0xb3f1c93d
const SWAP_SILVER_FOR_USDC_SELECTOR = '0xb3f1c93d'
// approve(address,uint256) - ERC20 approve for AGRC token
const APPROVE_SELECTOR = '0x095ea7b3'

// Encode uint256 parameter for contract call
const encodeUint256 = (value: bigint): string => {
  return value.toString(16).padStart(64, '0')
}

// Encode address parameter for contract call
const encodeAddress = (address: string): string => {
  return address.toLowerCase().replace('0x', '').padStart(64, '0')
}

export function useSwap() {
  // Store external provider (e.g., from Privy)
  const externalProviderRef = useRef<{ provider: EVMProvider; address: string } | null>(null)
  
  // Store wallet address for API-only swaps (Privy users without embedded wallets)
  const walletAddressRef = useRef<string | null>(null)
  
  // Set an external provider (for Privy wallets with signing capability)
  const setExternalProvider = useCallback((provider: EVMProvider | null, address?: string) => {
    if (provider && address) {
      externalProviderRef.current = { provider, address }
      walletAddressRef.current = address
    } else {
      externalProviderRef.current = null
    }
  }, [])
  
  // Set wallet address for API-only swaps (for Privy users without embedded wallet provider)
  const setWalletAddress = useCallback((address: string | null) => {
    walletAddressRef.current = address
  }, [])
  const [isLoading, setIsLoading] = useState(false)
  const [awaitingApproval, setAwaitingApproval] = useState(false)
  const [currentSwap, setCurrentSwap] = useState<SwapTransaction | null>(null)
  const [swapHistory, setSwapHistory] = useState<SwapTransaction[]>([])

  const calculateSilverAmount = useCallback((usdcAmount: number, pricePerGram: number): number => {
    // Calculate how many grams of silver for the given USDC amount
    return usdcAmount / pricePerGram
  }, [])

  const executeSwap = useCallback(async (
    usdcAmount: number,
    pricePerGram: number,
    direction: 'buy' | 'sell' = 'buy'
  ): Promise<SwapTransaction> => {
    const silverAmount = calculateSilverAmount(usdcAmount, pricePerGram)
    
    const swap: SwapTransaction = {
      id: `swap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending',
      usdcAmount,
      silverAmount,
      pricePerGram,
      txHash: null,
      timestamp: Date.now(),
      completedAt: null,
    }

    setCurrentSwap(swap)
    setSwapHistory(prev => [swap, ...prev])
    
    // Try to get provider - first check external (Privy), then MetaMask
    let ethereum: EVMProvider | null = null
    let walletAddress: string | null = null
    let useApiOnlyMode = false
    
    if (externalProviderRef.current) {
      ethereum = externalProviderRef.current.provider
      walletAddress = externalProviderRef.current.address
    } else {
      ethereum = getEVMProvider()
      walletAddress = ethereum?.selectedAddress || null
    }
    
    // If no provider but we have a wallet address (Privy without embedded wallet), use API-only mode
    if (!ethereum && walletAddressRef.current) {
      walletAddress = walletAddressRef.current
      useApiOnlyMode = true
    }
    
    if (!walletAddress) {
      const failedSwap: SwapTransaction = { ...swap, status: 'failed' }
      setCurrentSwap(failedSwap)
      throw new Error('Wallet not connected. Please connect your wallet first.')
    }
    
    setAwaitingApproval(true)

    try {
      let txHash: string = `privy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      // API-only mode for Privy users without embedded wallet
      if (useApiOnlyMode) {
        setAwaitingApproval(false)
        setIsLoading(true)
        
        // Update with simulated transaction hash
        const processingSwap: SwapTransaction = {
          ...swap,
          status: 'pending',
          txHash,
        }
        setCurrentSwap(processingSwap)
        
        // Call swap API directly without on-chain transaction
        const swapResponse = await fetch('/api/swap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            txHash,
            walletAddress,
            usdcAmount,
            silverAmount,
            pricePerGram,
            direction,
            apiOnly: true, // Mark as API-only swap
          }),
        })
        
        const swapResult = await swapResponse.json()
        
        if (!swapResult.success) {
          throw new Error(swapResult.error || 'Failed to process swap')
        }
        
        const completedSwap: SwapTransaction = {
          ...swap,
          status: 'completed',
          txHash,
          completedAt: Date.now(),
        }
        setCurrentSwap(completedSwap)
        setSwapHistory(prev => 
          prev.map(s => s.id === swap.id ? completedSwap : s)
        )
        setIsLoading(false)
        return completedSwap
      }
      
      // On-chain mode for MetaMask and Privy with embedded wallet
      if (!ethereum) {
        throw new Error('No wallet provider available')
      }
      
      // Check current network - handle various chainId formats from MetaMask
      const chainIdRaw = await ethereum.request({ method: 'eth_chainId' }) as string
      let chainIdInt: number
      if (typeof chainIdRaw === 'string' && chainIdRaw.startsWith('0x')) {
        chainIdInt = parseInt(chainIdRaw, 16)
      } else {
        chainIdInt = Number(chainIdRaw)
      }
      
      // If not on Arc Testnet, throw error instead of prompting to switch
      // User should already be on the correct network before swapping
      if (chainIdInt !== ARC_TESTNET.chainId) {
        throw new Error('Please switch to Arc Testnet in MetaMask before swapping')
      }
      
      console.log('[v0] Swap direction:', direction)
      console.log('[v0] USDC amount:', usdcAmount, 'Silver amount:', silverAmount)
      console.log('[v0] Swap contract:', SWAP_CONTRACT)
      console.log('[v0] AGRC contract:', AGRC_CONTRACT)
      
      if (direction === 'buy') {
        // Buy silver with USDC using SilverSwap contract
        // Contract uses USDC as ERC20 token (Arc native USDC with 18 decimals)
        // swapUsdcForSilver(uint256 usdcAmount, uint256 minSilverOut)
        const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
        // Allow 1% slippage on min silver out
        const minSilverOut = BigInt(Math.floor(silverAmount * 0.99 * Math.pow(10, AGRC_DECIMALS)))
        
        console.log('[v0] USDC amount wei:', usdcAmountWei.toString())
        console.log('[v0] Min silver out:', minSilverOut.toString())
        
        // Encode swapUsdcForSilver(uint256,uint256) call data
        const callData = SWAP_USDC_FOR_SILVER_SELECTOR + 
          encodeUint256(usdcAmountWei) + 
          encodeUint256(minSilverOut)
        
        // Send as payable with USDC value (Arc native USDC gas)
        const valueHex = '0x' + usdcAmountWei.toString(16)
        
        console.log('[v0] Buy call data:', callData)
        console.log('[v0] Value hex:', valueHex)
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: SWAP_CONTRACT,
            value: valueHex,
            data: callData,
          }],
        }) as string
      } else {
        // Sell silver for USDC using SilverSwap contract
        // swapSilverForUsdc(uint256 silverAmount, uint256 minUsdcOut)
        // First approve the SilverSwap contract to spend user's AGRC tokens
        const silverAmountUnits = BigInt(Math.floor(silverAmount * Math.pow(10, AGRC_DECIMALS)))
        // Allow 1% slippage on min USDC out
        const minUsdcOut = BigInt(Math.floor(usdcAmount * 0.99 * Math.pow(10, USDC_DECIMALS)))
        
        // Step 1: Approve SilverSwap contract to spend AGRC tokens
        const approveData = APPROVE_SELECTOR + 
          encodeAddress(SWAP_CONTRACT) + 
          encodeUint256(silverAmountUnits)
        
        await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: AGRC_CONTRACT,
            data: approveData,
          }],
        })
        
        // Wait for approval confirmation
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // Step 2: Call swapSilverForUsdc(uint256 silverAmount, uint256 minUsdcOut)
        const sellData = SWAP_SILVER_FOR_USDC_SELECTOR + 
          encodeUint256(silverAmountUnits) + 
          encodeUint256(minUsdcOut)
        
        console.log('[v0] Sell call data:', sellData)
        console.log('[v0] Silver amount units:', silverAmountUnits.toString())
        console.log('[v0] Min USDC out:', minUsdcOut.toString())
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: SWAP_CONTRACT,
            data: sellData,
          }],
        }) as string
      }
      
      setAwaitingApproval(false)
      setIsLoading(true)
      
      // Update with transaction hash
      const processingSwap: SwapTransaction = {
        ...swap,
        status: 'pending',
        txHash,
      }
      setCurrentSwap(processingSwap)
      
      // Wait for transaction confirmation
      // Arc has sub-second finality, so this should be fast
      let receipt = null
      let attempts = 0
      while (!receipt && attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 500))
        receipt = await ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash],
        })
        attempts++
      }
      
      // Call swap API to handle balance changes
      const swapResponse = await fetch('/api/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txHash,
          walletAddress,
          usdcAmount,
          silverAmount,
          pricePerGram,
          direction, // Pass direction to API
        }),
      })
      
      const swapResult = await swapResponse.json()
      
      if (!swapResult.success) {
        throw new Error(swapResult.error || 'Failed to process swap')
      }
      
      const completedSwap: SwapTransaction = {
        ...swap,
        status: 'completed',
        txHash,
        completedAt: Date.now(),
      }

      setCurrentSwap(completedSwap)
      setSwapHistory(prev => prev.map(s => s.id === swap.id ? completedSwap : s))

      return completedSwap
    } catch (err) {
      const failedSwap: SwapTransaction = {
        ...swap,
        status: 'failed',
      }
      setCurrentSwap(failedSwap)
      setSwapHistory(prev => prev.map(s => s.id === swap.id ? failedSwap : s))
      throw err
    } finally {
      setIsLoading(false)
      setAwaitingApproval(false)
    }
  }, [calculateSilverAmount])

  const clearCurrentSwap = useCallback(() => {
    setCurrentSwap(null)
  }, [])

  return {
    isLoading,
    awaitingApproval,
    currentSwap,
    swapHistory,
    calculateSilverAmount,
    executeSwap,
    clearCurrentSwap,
    setExternalProvider,
    setWalletAddress,
  }
}
