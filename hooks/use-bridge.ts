'use client'

import { useState, useCallback, useRef } from 'react'
import type { BridgeTransaction, BridgeQuote } from '@/lib/types'

// Circle CCTP Domain IDs
const CCTP_DOMAINS = {
  solana: 5,
  arc: 6, // Hypothetical domain ID for Arc
}

// Bridge state with real wallet approval flow
export function useBridge() {
  const [isLoading, setIsLoading] = useState(false)
  const [currentTransaction, setCurrentTransaction] = useState<BridgeTransaction | null>(null)
  const [transactions, setTransactions] = useState<BridgeTransaction[]>([])
  const [pendingApproval, setPendingApproval] = useState(false)
  
  // Refs to handle approval flow
  const approvalResolveRef = useRef<(() => void) | null>(null)
  const approvalRejectRef = useRef<((reason: string) => void) | null>(null)

  const getQuote = useCallback(async (amount: number): Promise<BridgeQuote> => {
    // In production, this would call a price oracle for SOL/USDC rate
    // Using a simulated SOL price for devnet demo
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // Simulated SOL price in USDC (devnet - this would be fetched from oracle in production)
    const solPriceUsd = 150.00 // Example: 1 SOL = $150 USDC
    const usdcAmount = amount * solPriceUsd
    const fee = usdcAmount * 0.001 // 0.1% bridge fee
    
    return {
      inputAmount: amount,
      outputAmount: usdcAmount - fee,
      fee,
      estimatedTime: 60, // ~1 minute for bridge
      route: ['Solana Devnet SOL', 'Swap', 'Circle CCTP', 'Arc USDC']
    }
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
    setPendingApproval(false)
  }, [])

  const initiateBridge = useCallback(async (
    amount: number,
    sourceAddress: string,
    destinationAddress: string
  ): Promise<BridgeTransaction> => {
    // Set pending approval - waiting for wallet signature
    setPendingApproval(true)
    
    const transaction: BridgeTransaction = {
      id: `bridge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending',
      amount,
      sourceChain: 'solana',
      destinationChain: 'arc',
      sourceAddress,
      destinationAddress,
      txHashSource: null,
      txHashDestination: null,
      attestationHash: null,
      timestamp: Date.now(),
      completedAt: null,
    }

    setCurrentTransaction(transaction)
    setTransactions(prev => [transaction, ...prev])

    // Wait for actual wallet approval - this creates a promise that only resolves
    // when the user clicks "Confirm" in the wallet approval UI
    try {
      await new Promise<void>((resolve, reject) => {
        approvalResolveRef.current = resolve
        approvalRejectRef.current = reject
      })
    } catch (error) {
      // User rejected the transaction
      const rejectedTx: BridgeTransaction = {
        ...transaction,
        status: 'failed',
      }
      setCurrentTransaction(rejectedTx)
      setTransactions(prev => prev.map(t => t.id === transaction.id ? rejectedTx : t))
      setPendingApproval(false)
      throw new Error(error as string)
    }
    
    setPendingApproval(false)
    setIsLoading(true)

    // Simulate the bridge process with sub-second updates
    try {
      // Step 1: Burn on Solana (simulate after approval)
      await new Promise(resolve => setTimeout(resolve, 800))
      const updatedTx1: BridgeTransaction = {
        ...transaction,
        txHashSource: `${Math.random().toString(36).substr(2, 44)}`,
        status: 'attesting',
      }
      setCurrentTransaction(updatedTx1)
      setTransactions(prev => prev.map(t => t.id === transaction.id ? updatedTx1 : t))

      // Step 2: Circle Attestation (simulate)
      await new Promise(resolve => setTimeout(resolve, 600))
      const updatedTx2: BridgeTransaction = {
        ...updatedTx1,
        attestationHash: `0x${Math.random().toString(36).substr(2, 64)}`,
      }
      setCurrentTransaction(updatedTx2)
      setTransactions(prev => prev.map(t => t.id === transaction.id ? updatedTx2 : t))

      // Step 3: Mint on Arc (simulate)
      await new Promise(resolve => setTimeout(resolve, 400))
      const completedTx: BridgeTransaction = {
        ...updatedTx2,
        status: 'completed',
        txHashDestination: `0x${Math.random().toString(36).substr(2, 64)}`,
        completedAt: Date.now(),
      }
      setCurrentTransaction(completedTx)
      setTransactions(prev => prev.map(t => t.id === transaction.id ? completedTx : t))

      return completedTx
    } catch (error) {
      const failedTx: BridgeTransaction = {
        ...transaction,
        status: 'failed',
      }
      setCurrentTransaction(failedTx)
      setTransactions(prev => prev.map(t => t.id === transaction.id ? failedTx : t))
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clearCurrentTransaction = useCallback(() => {
    setCurrentTransaction(null)
  }, [])

  return {
    isLoading,
    pendingApproval,
    currentTransaction,
    transactions,
    getQuote,
    initiateBridge,
    clearCurrentTransaction,
    confirmApproval,
    rejectApproval,
    CCTP_DOMAINS,
  }
}
