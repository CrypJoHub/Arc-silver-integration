'use client'

import { useState, useCallback } from 'react'
import type { SwapTransaction } from '@/lib/types'

// EVM Provider type for signing
type EVMProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  selectedAddress: string | null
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

  const calculateSilverAmount = useCallback((usdcAmount: number, pricePerGram: number): number => {
    // Calculate how many grams of silver for the given USDC amount
    return usdcAmount / pricePerGram
  }, [])

  const executeSwap = useCallback(async (
    usdcAmount: number,
    pricePerGram: number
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
    
    // Request wallet signature from MetaMask
    setAwaitingApproval(true)

    try {
      const ethereum = getEVMProvider()
      if (!ethereum || !ethereum.selectedAddress) {
        throw new Error('MetaMask wallet not connected')
      }
      
      // Create a message for the user to sign (in production, this would be a contract call)
      const message = 
        `Arc Silver Swap\n\n` +
        `Swap ${usdcAmount} USDC for ${silverAmount.toFixed(4)}g ASLV\n` +
        `Price: $${pricePerGram.toFixed(4)}/gram\n` +
        `Timestamp: ${new Date().toISOString()}\n` +
        `Transaction ID: ${swap.id}`
      
      // This triggers the MetaMask wallet popup for user approval
      await ethereum.request({
        method: 'personal_sign',
        params: [message, ethereum.selectedAddress],
      })
      
      setAwaitingApproval(false)
      setIsLoading(true)
      
      // Update status to processing after approval
      const processingSwap: SwapTransaction = {
        ...swap,
        status: 'pending',
      }
      setCurrentSwap(processingSwap)
      
      // Step 2: Simulate Arc's sub-second finality after approval
      await new Promise(resolve => setTimeout(resolve, 600))
      
      const completedSwap: SwapTransaction = {
        ...swap,
        status: 'completed',
        txHash: `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`,
        completedAt: Date.now(),
      }

      setCurrentSwap(completedSwap)
      setSwapHistory(prev => prev.map(s => s.id === swap.id ? completedSwap : s))

      return completedSwap
    } catch (error) {
      // User rejected or error occurred
      const failedSwap: SwapTransaction = {
        ...swap,
        status: 'failed',
      }
      setCurrentSwap(failedSwap)
      setSwapHistory(prev => prev.map(s => s.id === swap.id ? failedSwap : s))
      throw error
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
  }
}
