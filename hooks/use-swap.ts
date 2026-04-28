'use client'

import { useState, useCallback } from 'react'
import type { SwapTransaction } from '@/lib/types'
import { CONTRACT_ADDRESSES, ARC_TESTNET } from '@/lib/contracts'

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

// USDC has 6 decimals
const USDC_DECIMALS = 6

// Encode ERC20 transfer function call
function encodeTransferData(to: string, amount: bigint): string {
  // transfer(address,uint256) selector = 0xa9059cbb
  const selector = '0xa9059cbb'
  // Pad address to 32 bytes (remove 0x, pad to 64 chars)
  const paddedAddress = to.toLowerCase().replace('0x', '').padStart(64, '0')
  // Pad amount to 32 bytes
  const paddedAmount = amount.toString(16).padStart(64, '0')
  return selector + paddedAddress + paddedAmount
}

// Swap contract address (in production, this would be a deployed DEX contract)
// For demo, we'll do a direct USDC transfer to simulate the swap
const SWAP_TREASURY = '0x000000000000000000000000000000000000dEaD' // burn address for demo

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
      if (chainId !== ARC_TESTNET.chainIdHex) {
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
      const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
      
      // Encode the transfer call data
      const data = encodeTransferData(SWAP_TREASURY, usdcAmountWei)
      
      // Send actual USDC transfer transaction
      // This will prompt MetaMask for approval
      console.log('[v0] Sending USDC transfer on Arc Testnet:', {
        from: ethereum.selectedAddress,
        to: CONTRACT_ADDRESSES.usdc,
        amount: usdcAmount,
      })
      
      const txHash = await ethereum.request({
        method: 'eth_sendTransaction',
        params: [{
          from: ethereum.selectedAddress,
          to: CONTRACT_ADDRESSES.usdc, // USDC contract on Arc
          data: data,
          // Gas will be estimated automatically, paid in USDC on Arc
        }],
      }) as string
      
      console.log('[v0] Transaction sent:', txHash)
      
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
      
      console.log('[v0] Transaction confirmed:', receipt)
      
      const completedSwap: SwapTransaction = {
        ...swap,
        status: 'completed',
        txHash,
        completedAt: Date.now(),
      }

      setCurrentSwap(completedSwap)
      setSwapHistory(prev => prev.map(s => s.id === swap.id ? completedSwap : s))

      return completedSwap
    } catch (error) {
      console.error('[v0] Swap transaction failed:', error)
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
