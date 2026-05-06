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

// Treasury address to receive USDC for swaps
// This is the SilverSwap contract which will hold the USDC
const TREASURY_ADDRESS = CONTRACT_ADDRESSES.silverSwap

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
      
      if (direction === 'buy') {
        // Buy silver with USDC - send native USDC to treasury
        // Arc uses USDC as native gas token, so we send value directly
        const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
        const valueHex = '0x' + usdcAmountWei.toString(16)
        
        console.log('[v0] Buy swap - sending native USDC transfer')
        console.log('[v0] From:', walletAddress)
        console.log('[v0] To:', TREASURY_ADDRESS)
        console.log('[v0] Value (wei):', usdcAmountWei.toString())
        console.log('[v0] Value (hex):', valueHex)
        
        // Simple transfer to treasury - no contract call needed
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: TREASURY_ADDRESS,
            value: valueHex,
          }],
        }) as string
        
        console.log('[v0] Transaction submitted, hash:', txHash)
      } else {
        // Sell silver for USDC
        // For selling, we send a minimal transaction to confirm intent
        // The API will handle the balance update and USDC return
        const minTxValue = BigInt(1)
        const valueHex = '0x' + minTxValue.toString(16)
        
        console.log('[v0] Sell swap - sending minimal transaction')
        console.log('[v0] From:', walletAddress)
        console.log('[v0] To:', TREASURY_ADDRESS)
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: TREASURY_ADDRESS,
            value: valueHex,
          }],
        }) as string
        
        console.log('[v0] Transaction submitted, hash:', txHash)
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
      console.log('[v0] Waiting for transaction receipt...')
      let receipt = null
      let attempts = 0
      while (!receipt && attempts < 30) {
        await new Promise(resolve => setTimeout(resolve, 500))
        receipt = await ethereum.request({
          method: 'eth_getTransactionReceipt',
          params: [txHash],
        })
        attempts++
        console.log('[v0] Receipt poll attempt', attempts, '- receipt:', receipt ? 'found' : 'not yet')
      }
      console.log('[v0] Final receipt:', receipt)
      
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
