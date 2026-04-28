'use client'

import { useState, useCallback } from 'react'
import type { SwapTransaction } from '@/lib/types'
import { ARC_TESTNET } from '@/lib/contracts'

// EVM Provider type for transactions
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

// USDC has 18 decimals as native currency on Arc (like ETH)
const USDC_DECIMALS = 18

// Swap treasury address - receives USDC for silver swaps
// In production, this would be a proper swap contract
const SWAP_TREASURY = '0x000000000000000000000000000000000000dEaD'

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
    
    const ethereum = getEVMProvider()
    if (!ethereum || !ethereum.selectedAddress) {
      const failedSwap: SwapTransaction = { ...swap, status: 'failed' }
      setCurrentSwap(failedSwap)
      throw new Error('MetaMask wallet not connected')
    }
    
    setAwaitingApproval(true)

    try {
      // First, ensure we're on Arc Testnet
      const chainId = await ethereum.request({ method: 'eth_chainId' }) as string
      const chainIdInt = parseInt(chainId, 16)
      
      // Check both hex and int comparison
      const isOnArc = chainId.toLowerCase() === ARC_TESTNET.chainIdHex.toLowerCase() || chainIdInt === ARC_TESTNET.chainId
      if (!isOnArc) {
        // Try to switch to Arc Testnet
        try {
          await ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: ARC_TESTNET.chainIdHex }],
          })
        } catch (switchError: unknown) {
          // If chain not added, add it
          if ((switchError as { code?: number }).code === 4902) {
            await ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [{
                chainId: ARC_TESTNET.chainIdHex,
                chainName: ARC_TESTNET.name,
                nativeCurrency: ARC_TESTNET.nativeCurrency,
                rpcUrls: [ARC_TESTNET.rpcUrl],
                blockExplorerUrls: [ARC_TESTNET.blockExplorer],
              }],
            })
          } else {
            throw switchError
          }
        }
      }
      
      // Convert USDC amount to smallest unit (6 decimals)
      // USDC is the NATIVE currency on Arc, so we send it like ETH
      const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
      const valueHex = '0x' + usdcAmountWei.toString(16)
      
      // Send native USDC transfer (like ETH on Ethereum)
      // On Arc, USDC is the native gas token
      const txHash = await ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: ethereum.selectedAddress,
          to: SWAP_TREASURY,
          value: valueHex,
        }],
      }) as string
      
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
      
      // Call swap API to credit silver balance
      const swapResponse = await fetch('/api/swap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txHash,
          walletAddress: ethereum.selectedAddress,
          usdcAmount,
          silverAmount,
          pricePerGram,
        }),
      })
      
      const swapResult = await swapResponse.json()
      
      if (!swapResult.success) {
        throw new Error(swapResult.error || 'Failed to credit silver')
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
  }
}
