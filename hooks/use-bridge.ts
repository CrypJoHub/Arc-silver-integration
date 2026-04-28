'use client'

import { useState, useCallback } from 'react'
import type { BridgeTransaction, BridgeQuote } from '@/lib/types'

// Circle CCTP Domain IDs
const CCTP_DOMAINS = {
  solana: 5,
  arc: 6, // Hypothetical domain ID for Arc
}

// Phantom provider type for signing
type PhantomProvider = {
  signMessage: (message: Uint8Array, encoding: string) => Promise<{ signature: Uint8Array }>
  signTransaction: (transaction: unknown) => Promise<unknown>
  isConnected: boolean
  publicKey?: { toString: () => string }
}

// Get Phantom provider
const getPhantomProvider = (): PhantomProvider | null => {
  if (typeof window !== 'undefined') {
    const provider = (window as unknown as { solana?: { isPhantom?: boolean } }).solana
    if (provider?.isPhantom) {
      return provider as unknown as PhantomProvider
    }
  }
  return null
}

// Bridge state with real wallet signing
export function useBridge() {
  const [isLoading, setIsLoading] = useState(false)
  const [currentTransaction, setCurrentTransaction] = useState<BridgeTransaction | null>(null)
  const [transactions, setTransactions] = useState<BridgeTransaction[]>([])
  const [pendingApproval, setPendingApproval] = useState(false)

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

  const initiateBridge = useCallback(async (
    amount: number,
    sourceAddress: string,
    destinationAddress: string
  ): Promise<BridgeTransaction> => {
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

    // Request wallet signature from Phantom
    setPendingApproval(true)
    
    try {
      const phantom = getPhantomProvider()
      if (!phantom) {
        throw new Error('Phantom wallet not found')
      }
      
      // Create a message for the user to sign (in production, this would be a real transaction)
      const message = new TextEncoder().encode(
        `Arc Bridge Transaction\n\n` +
        `Bridge ${amount} SOL from Solana Devnet to Arc USDC\n` +
        `Destination: ${destinationAddress}\n` +
        `Timestamp: ${new Date().toISOString()}\n` +
        `Transaction ID: ${transaction.id}`
      )
      
      // This triggers the Phantom wallet popup for user approval
      await phantom.signMessage(message, 'utf8')
      
    } catch (error) {
      // User rejected or wallet error
      const rejectedTx: BridgeTransaction = {
        ...transaction,
        status: 'failed',
      }
      setCurrentTransaction(rejectedTx)
      setTransactions(prev => prev.map(t => t.id === transaction.id ? rejectedTx : t))
      setPendingApproval(false)
      throw new Error(error instanceof Error ? error.message : 'Transaction rejected')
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
    CCTP_DOMAINS,
  }
}
