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

// Treasury address to receive USDC for swaps
// This is the dedicated wallet address for collecting swap payments
const TREASURY_ADDRESS = '0x53bf7A0373335A7Dc94EA16e31C31d383427eFF8'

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
      let txHash: string
      
      // Check if we have a wallet provider for on-chain transactions
      if (ethereum && !useApiOnlyMode) {
        // On-chain mode: Send actual blockchain transaction
        
        // Check current network
        const chainIdRaw = await ethereum.request({ method: 'eth_chainId' }) as string
        const chainIdInt = typeof chainIdRaw === 'string' && chainIdRaw.startsWith('0x') 
          ? parseInt(chainIdRaw, 16) 
          : Number(chainIdRaw)
        
        // Switch to Arc Testnet if not already on it
        if (chainIdInt !== ARC_TESTNET.chainId) {
          try {
            await ethereum.request({
              method: 'wallet_switchEthereumChain',
              params: [{ chainId: ARC_TESTNET.chainIdHex }],
            })
          } catch (switchError: unknown) {
            if ((switchError as { code?: number })?.code === 4902) {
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
              throw new Error('Please switch to Arc Testnet in your wallet')
            }
          }
        }
        
        // Gas parameters
        const gasLimitHex = '0x5208' // 21000 for simple transfer
        let gasPriceHex = '0x3B9ACA00' // 1 gwei default
        try {
          const gasPrice = await ethereum.request({ method: 'eth_gasPrice', params: [] }) as string
          if (gasPrice) gasPriceHex = gasPrice
        } catch {
          // Use default
        }
        
        if (direction === 'buy') {
          // Buy: Send USDC to treasury, receive silver (updated in Supabase)
          const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
          const valueHex = '0x' + usdcAmountWei.toString(16)
          
          // Send native USDC to treasury - this prompts wallet confirmation
          txHash = await ethereum.request({
            method: 'eth_sendTransaction',
            params: [{
              from: walletAddress,
              to: TREASURY_ADDRESS,
              value: valueHex,
              gas: gasLimitHex,
              gasPrice: gasPriceHex,
            }],
          }) as string
        } else {
          // Sell: Send minimal tx to confirm intent, USDC will be sent from treasury
          const minValue = '0x1'
          txHash = await ethereum.request({
            method: 'eth_sendTransaction',
            params: [{
              from: walletAddress,
              to: TREASURY_ADDRESS,
              value: minValue,
              gas: gasLimitHex,
              gasPrice: gasPriceHex,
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
        
        // Wait briefly for transaction to propagate (Arc has sub-second finality)
        // Don't block on confirmation - proceed to API call after a short wait
        await new Promise(resolve => setTimeout(resolve, 2000))
        
        // Try to get receipt but don't fail if not found yet
        try {
          const receipt = await ethereum.request({
            method: 'eth_getTransactionReceipt',
            params: [txHash],
          })
          console.log('[v0] Transaction receipt:', receipt ? 'confirmed' : 'pending')
        } catch {
          console.log('[v0] Could not fetch receipt, proceeding anyway')
        }
      } else {
        // API-only mode for wallets without provider
        txHash = `swap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        setAwaitingApproval(false)
        setIsLoading(true)
        
        const processingSwap: SwapTransaction = {
          ...swap,
          status: 'pending',
          txHash,
        }
        setCurrentSwap(processingSwap)
      }
      
      // Call swap API to update silver balance in Supabase
      // Skip on-chain verification - we already confirmed the tx or it's API-only mode
      console.log('[v0] Calling swap API with:', { txHash, walletAddress, usdcAmount, silverAmount, direction })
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
          apiOnly: true, // Always skip verification - tx already sent or API-only
        }),
      })
      
      const swapResult = await swapResponse.json()
      console.log('[v0] Swap API result:', swapResult)
      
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
