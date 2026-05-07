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
const TREASURY_ADDRESS = '0x9623A156Afcce983768b74aEd2af4c404c242700'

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
      let txHash: string = `swap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      
      // API-only mode for Privy users without embedded wallet
      if (useApiOnlyMode) {
        setAwaitingApproval(false)
        setIsLoading(true)
        
        // Update with simulated transaction hash
        const processingSwap: SwapTransaction = {
          ...swap,
          status: 'pending',
          txHash,
        }
        setCurrentSwap(processingSwap)
        
        // Call swap API directly without on-chain transaction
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
        setIsLoading(false)
        return completedSwap
      }
      
      // On-chain mode for MetaMask and Privy with embedded wallet
      if (!ethereum) {
        throw new Error('No wallet provider available')
      }
      
      // Check current network
      const chainIdRaw = await ethereum.request({ method: 'eth_chainId' }) as string
      let chainIdInt: number
      if (typeof chainIdRaw === 'string' && chainIdRaw.startsWith('0x')) {
        chainIdInt = parseInt(chainIdRaw, 16)
      } else {
        chainIdInt = Number(chainIdRaw)
      }
      
      // If not on Arc Testnet, prompt to switch
      if (chainIdInt !== ARC_TESTNET.chainId) {
        try {
          await ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: ARC_TESTNET.chainIdHex }],
          })
        } catch (switchError: unknown) {
          // Chain not added, try to add it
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
      
      // Gas parameters for transactions
      const gasLimitHex = '0xC350' // 50000 in hex
      
      // Fetch current gas price from the network
      let gasPriceHex = '0x3B9ACA00' // 1 gwei default
      try {
        const gasPrice = await ethereum.request({
          method: 'eth_gasPrice',
          params: [],
        }) as string
        if (gasPrice) {
          gasPriceHex = gasPrice
        }
      } catch {
        // Use default gas price if fetch fails
      }
      
      if (direction === 'buy') {
        // Buy silver with USDC - send native USDC to treasury
        const usdcAmountWei = BigInt(Math.floor(usdcAmount * Math.pow(10, USDC_DECIMALS)))
        const valueHex = '0x' + usdcAmountWei.toString(16)
        
        // Send transaction to treasury - this triggers wallet confirmation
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
        // Sell silver for USDC - minimal tx to confirm intent
        const minTxValue = BigInt(1)
        const valueHex = '0x' + minTxValue.toString(16)
        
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
    setWalletAddress,
  }
}
