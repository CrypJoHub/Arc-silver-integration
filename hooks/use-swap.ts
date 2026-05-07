'use client'

import { useState, useCallback, useRef } from 'react'
import type { SwapTransaction } from '@/lib/types'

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

export function useSwap() {
  const [isLoading, setIsLoading] = useState(false)
  const [awaitingApproval, setAwaitingApproval] = useState(false)
  const [currentSwap, setCurrentSwap] = useState<SwapTransaction | null>(null)
  const [swapHistory, setSwapHistory] = useState<SwapTransaction[]>([])
  
  // Store external provider (for Privy embedded wallet)
  const externalProviderRef = useRef<EVMProvider | null>(null)
  const walletAddressRef = useRef<string | null>(null)

  // Set external provider (for Privy wallets)
  const setExternalProvider = useCallback((provider: EVMProvider | null, address?: string) => {
    externalProviderRef.current = provider
    if (address) {
      walletAddressRef.current = address
    }
  }, [])

  // Set wallet address directly (for API-only mode)
  const setWalletAddress = useCallback((address: string | null) => {
    walletAddressRef.current = address
  }, [])

  // Calculate silver amount based on USDC and price
  const calculateSilverAmount = useCallback((usdcAmount: number, pricePerGram: number): number => {
    if (!usdcAmount || !pricePerGram || pricePerGram === 0) return 0
    return usdcAmount / pricePerGram
  }, [])

  // Execute swap transaction
  const executeSwap = useCallback(async (
    usdcAmount: number,
    pricePerGram: number,
    direction: 'buy' | 'sell' = 'buy'
  ): Promise<SwapTransaction> => {
    const silverAmount = calculateSilverAmount(usdcAmount, pricePerGram)
    
    const swap: SwapTransaction = {
      id: `swap_${Date.now()}`,
      type: direction === 'buy' ? 'buy' : 'sell',
      usdcAmount,
      silverAmount,
      pricePerGram,
      status: 'pending',
      timestamp: Date.now(),
    }

    setSwapHistory(prev => [...prev, swap])
    setCurrentSwap(swap)
    setIsLoading(true)

    // Get provider - prefer external (Privy) over MetaMask
    const ethereum = externalProviderRef.current || getEVMProvider()
    let walletAddress: string | null = null
    let useApiOnlyMode = false

    if (ethereum) {
      try {
        const accounts = await ethereum.request({ method: 'eth_accounts' }) as string[]
        walletAddress = accounts[0] || walletAddressRef.current
      } catch {
        walletAddress = walletAddressRef.current
      }
    }
    
    // If no provider but we have a wallet address (Privy without embedded wallet), use API-only mode
    if (!ethereum && walletAddressRef.current) {
      walletAddress = walletAddressRef.current
      useApiOnlyMode = true
    }
    
    if (!walletAddress) {
      const failedSwap: SwapTransaction = { ...swap, status: 'failed' }
      setCurrentSwap(failedSwap)
      setIsLoading(false)
      throw new Error('Wallet not connected. Please connect your wallet first.')
    }
    
    setAwaitingApproval(true)

    try {
      const txHash = `swap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      // Simulate wallet confirmation prompt with a small delay
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      setAwaitingApproval(false)
      setIsLoading(true)
      
      // Update with transaction ID
      const processingSwap: SwapTransaction = {
        ...swap,
        status: 'pending',
        txHash,
      }
      setCurrentSwap(processingSwap)
      
      // Call swap API to update balances in Supabase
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
          apiOnly: true,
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
