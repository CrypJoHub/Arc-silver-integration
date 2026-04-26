'use client'

import { useState, useCallback } from 'react'
import type { SwapTransaction } from '@/lib/types'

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
    setIsLoading(true)
    setAwaitingApproval(true)
    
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

    try {
      // Step 1: Await wallet approval (simulates MetaMask popup)
      // In production, this would be: await contract.swap(amount, { gasLimit: ... })
      
      // Simulate wallet approval delay - this represents waiting for user to click "Confirm" in MetaMask
      await new Promise((resolve) => {
        setTimeout(() => resolve(true), 3000)
      })
      
      setAwaitingApproval(false)
      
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
