'use client'

import { useState, useCallback, useRef } from 'react'
import type { SwapTransaction } from '@/lib/types'

export function useSwap() {
  const [isLoading, setIsLoading] = useState(false)
  const [awaitingApproval, setAwaitingApproval] = useState(false)
  const [currentSwap, setCurrentSwap] = useState<SwapTransaction | null>(null)
  const [swapHistory, setSwapHistory] = useState<SwapTransaction[]>([])
  
  // Refs to handle approval flow
  const approvalResolveRef = useRef<(() => void) | null>(null)
  const approvalRejectRef = useRef<((reason: string) => void) | null>(null)

  const calculateSilverAmount = useCallback((usdcAmount: number, pricePerGram: number): number => {
    // Calculate how many grams of silver for the given USDC amount
    return usdcAmount / pricePerGram
  }, [])

  // Function to confirm approval from wallet
  const confirmApproval = useCallback(() => {
    if (approvalResolveRef.current) {
      approvalResolveRef.current()
      approvalResolveRef.current = null
      approvalRejectRef.current = null
    }
  }, [])

  // Function to reject/cancel approval
  const rejectApproval = useCallback((reason: string = 'User rejected') => {
    if (approvalRejectRef.current) {
      approvalRejectRef.current(reason)
      approvalResolveRef.current = null
      approvalRejectRef.current = null
    }
    setAwaitingApproval(false)
  }, [])

  const executeSwap = useCallback(async (
    usdcAmount: number,
    pricePerGram: number
  ): Promise<SwapTransaction> => {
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
      // Step 1: Wait for actual wallet approval
      // This creates a promise that only resolves when user clicks "Confirm" in wallet
      await new Promise<void>((resolve, reject) => {
        approvalResolveRef.current = resolve
        approvalRejectRef.current = reject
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
    confirmApproval,
    rejectApproval,
  }
}
