'use client'

import { useState, useCallback, useRef } from 'react'
import type { SwapTransaction } from '@/lib/types'
import { ARC_TESTNET } from '@/lib/contracts'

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

// Swap treasury address - receives USDC for silver swaps
// In production, this would be a proper swap contract
const SWAP_TREASURY = '0x000000000000000000000000000000000000dEaD'

export function useSwap() {
  // Store external provider (e.g., from Privy)
  const externalProviderRef = useRef<{ provider: EVMProvider; address: string } | null>(null)
  
  // Set an external provider (for Privy wallets)
  const setExternalProvider = useCallback((provider: EVMProvider | null, address?: string) => {
    if (provider && address) {
      externalProviderRef.current = { provider, address }
    } else {
      externalProviderRef.current = null
    }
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
    
    if (externalProviderRef.current) {
      ethereum = externalProviderRef.current.provider
      walletAddress = externalProviderRef.current.address
    } else {
      ethereum = getEVMProvider()
      walletAddress = ethereum?.selectedAddress || null
    }
    
    if (!ethereum || !walletAddress) {
      const failedSwap: SwapTransaction = { ...swap, status: 'failed' }
      setCurrentSwap(failedSwap)
      throw new Error('Wallet not connected. Please connect your wallet first.')
    }
    
    setAwaitingApproval(true)

    try {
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
      
      let txHash: string
      
      if (direction === 'buy') {
        // Buy silver with USDC - send USDC to treasury
        const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
        const valueHex = '0x' + usdcAmountWei.toString(16)
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: SWAP_TREASURY,
            value: valueHex,
          }],
        }) as string
      } else {
        // Sell silver for USDC - this is handled by the API
        // We send a minimal transaction to confirm the swap intent
        // The API will deduct silver and credit USDC
        const minTxValue = BigInt(1) // Minimal wei to confirm intent
        const valueHex = '0x' + minTxValue.toString(16)
        
        txHash = await ethereum.request({
          method: 'eth_sendTransaction',
          params: [{
            from: walletAddress,
            to: SWAP_TREASURY,
            value: valueHex,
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
  }
}
