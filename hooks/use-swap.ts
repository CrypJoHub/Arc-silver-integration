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

// Arc native USDC has 6 decimals for ERC-20 interface compatibility
// But as native gas token, it uses 18 decimals (like ETH)
const USDC_NATIVE_DECIMALS = 18

// Silver token has 4 decimals
const SILVER_DECIMALS = 4

// SilverSwap contract address
const SWAP_CONTRACT = CONTRACT_ADDRESSES.silverSwap

// Function selectors for SilverSwapArcOptimized (payable functions for native USDC)
// buyWithNativeUsdc(uint256 minSilverOut) payable - receives native USDC via msg.value
const BUY_WITH_NATIVE_USDC_SELECTOR = '0x9d5c3b9a'
// sellForNativeUsdc(uint256 silverAmount, uint256 minUsdcOut) - burns silver, returns native USDC
const SELL_FOR_NATIVE_USDC_SELECTOR = '0x3a4f7a25'

// ERC-20 approve selector for silver token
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
      
      // Gas parameters for transactions
      // Use higher gas limit to ensure tx goes through (50000 for safety margin)
      const gasLimitHex = '0xC350' // 50000 in hex
      
      // Fetch current gas price from the network
      let gasPriceHex = '0x3B9ACA00' // 1 gwei default
      try {
        const gasPrice = await ethereum.request({
          method: 'eth_gasPrice',
          params: [],
        }) as string
        if (gasPrice) {
          gasPriceHex = gasPrice
        }
      } catch {
        // Use default gas price if fetch fails
      }
      
      // Higher gas limit for contract interactions (150000)
      const contractGasLimit = '0x249F0'
      
      if (direction === 'buy') {
        // Buy silver with native USDC via SilverSwapArcOptimized
        // Native USDC uses 18 decimals (like ETH)
        const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_NATIVE_DECIMALS)))
        // Silver uses 4 decimals, allow 1% slippage
        const minSilverOut = BigInt(Math.floor(silverAmount * 0.99 * Math.pow(10, SILVER_DECIMALS)))
        
        // buyWithNativeUsdc(uint256 minSilverOut) - payable function
        // Send native USDC as msg.value, contract mints silver tokens
        const swapData = BUY_WITH_NATIVE_USDC_SELECTOR + encodeUint256(minSilverOut)
        const valueHex = '0x' + usdcAmountWei.toString(16)
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: SWAP_CONTRACT,
            value: valueHex,
            data: swapData,
            gas: contractGasLimit,
            gasPrice: gasPriceHex,
          }],
        }) as string
      } else {
        // Sell silver for native USDC via SilverSwapArcOptimized
        const silverAmountUnits = BigInt(Math.floor(silverAmount * Math.pow(10, SILVER_DECIMALS)))
        // Allow 1% slippage on USDC out (use 6 decimals for calculation, will be returned as native)
        const minUsdcOut = BigInt(Math.floor(usdcAmount * 0.99 * Math.pow(10, 6)))
        
        // Step 1: Approve SilverSwap to spend AGRC tokens
        const approveData = APPROVE_SELECTOR + 
          encodeAddress(SWAP_CONTRACT) + 
          encodeUint256(silverAmountUnits)
        
        await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: CONTRACT_ADDRESSES.arcSilver,
            data: approveData,
            gas: contractGasLimit,
            gasPrice: gasPriceHex,
          }],
        })
        
        // Wait for approval to be mined
        await new Promise(resolve => setTimeout(resolve, 2000))
        
        // Step 2: sellForNativeUsdc(uint256 silverAmount, uint256 minUsdcOut)
        const swapData = SELL_FOR_NATIVE_USDC_SELECTOR + 
          encodeUint256(silverAmountUnits) + 
          encodeUint256(minUsdcOut)
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: SWAP_CONTRACT,
            data: swapData,
            gas: contractGasLimit,
            gasPrice: gasPriceHex,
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
