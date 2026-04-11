'use client'

import { useState, useCallback, useEffect } from 'react'
import type { WalletState } from '@/lib/types'
import { ARC_TESTNET } from '@/lib/contracts'

// Solana Devnet Configuration
const SOLANA_DEVNET = {
  name: 'Solana Devnet',
  rpcUrl: 'https://api.devnet.solana.com',
  explorer: 'https://explorer.solana.com/?cluster=devnet',
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    address: null,
    chain: null,
    balance: {
      usdc: 0,
      silver: 0,
    },
  })
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Check if Phantom is installed
  const getPhantomProvider = useCallback(() => {
    if (typeof window !== 'undefined') {
      const provider = (window as unknown as { solana?: { isPhantom?: boolean } }).solana
      if (provider?.isPhantom) {
        return provider as unknown as {
          connect: () => Promise<{ publicKey: { toString: () => string } }>
          disconnect: () => Promise<void>
          on: (event: string, callback: () => void) => void
          isConnected: boolean
        }
      }
    }
    return null
  }, [])

  // Check if MetaMask/EVM wallet is installed
  const getEVMProvider = useCallback(() => {
    if (typeof window !== 'undefined') {
      return (window as unknown as { ethereum?: {
        request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
        on: (event: string, callback: (...args: unknown[]) => void) => void
        removeListener: (event: string, callback: (...args: unknown[]) => void) => void
        selectedAddress: string | null
        isMetaMask?: boolean
      } }).ethereum || null
    }
    return null
  }, [])

  // Connect to Phantom (Solana)
  const connectSolana = useCallback(async () => {
    setIsConnecting(true)
    setError(null)

    try {
      const provider = getPhantomProvider()
      
      if (!provider) {
        window.open('https://phantom.app/', '_blank')
        throw new Error('Phantom wallet not found. Please install Phantom.')
      }

      const response = await provider.connect()
      const publicKey = response.publicKey.toString()

      // Fetch real SOL balance from Solana devnet
      let solBalance = 0
      try {
        const balanceResponse = await fetch(SOLANA_DEVNET.rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getBalance',
            params: [publicKey],
          }),
        })
        const balanceData = await balanceResponse.json()
        solBalance = (balanceData.result?.value || 0) / 1e9
      } catch (e) {
        console.error('Failed to fetch SOL balance:', e)
      }

      // For testnet demo, provide some USDC balance
      // In production, query SPL token account for actual USDC balance
      const usdcBalance = solBalance > 0 ? solBalance * 150 : 5000

      setWallet({
        connected: true,
        address: publicKey,
        chain: 'solana',
        balance: {
          usdc: usdcBalance,
          silver: 0,
        },
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Solana wallet'
      setError(message)
      console.error('Solana connection error:', err)
    } finally {
      setIsConnecting(false)
    }
  }, [getPhantomProvider])

  // Connect to MetaMask/EVM wallet (Arc)
  const connectArc = useCallback(async () => {
    setIsConnecting(true)
    setError(null)

    try {
      const provider = getEVMProvider()
      
      if (!provider) {
        window.open('https://metamask.io/download/', '_blank')
        throw new Error('MetaMask not found. Please install MetaMask.')
      }

      // Request account access
      const accounts = await provider.request({ method: 'eth_requestAccounts' }) as string[]
      const address = accounts[0]

      // Try to switch to Arc Testnet, add it if not present
      try {
        await provider.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: ARC_TESTNET.chainIdHex }],
        })
      } catch (switchError: unknown) {
        // Chain not added, add it
        if ((switchError as { code?: number }).code === 4902) {
          await provider.request({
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
          // If user rejected or other error, continue with current chain
          console.warn('Could not switch to Arc Testnet:', switchError)
        }
      }

      // Get balance
      let balance = 0
      try {
        const balanceHex = await provider.request({
          method: 'eth_getBalance',
          params: [address, 'latest'],
        }) as string
        balance = parseInt(balanceHex, 16) / 1e18
      } catch (e) {
        console.error('Failed to fetch balance:', e)
      }

      // For testnet demo, provide balances
      // In production, query actual USDC and ASLV token balances
      setWallet({
        connected: true,
        address,
        chain: 'arc',
        balance: {
          usdc: balance > 0 ? balance * 1000 : 2500,
          silver: balance > 0 ? balance * 50 : 100,
        },
      })

      // Listen for account changes
      provider.on('accountsChanged', (newAccounts: unknown) => {
        const accts = newAccounts as string[]
        if (accts.length === 0) {
          setWallet({
            connected: false,
            address: null,
            chain: null,
            balance: { usdc: 0, silver: 0 },
          })
        } else {
          setWallet(prev => ({ ...prev, address: accts[0] }))
        }
      })

      // Listen for chain changes
      provider.on('chainChanged', () => {
        window.location.reload()
      })

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Arc wallet'
      setError(message)
      console.error('Arc connection error:', err)
    } finally {
      setIsConnecting(false)
    }
  }, [getEVMProvider])

  // Connect with email (Circle Programmable Wallets)
  const connectWithEmail = useCallback(async (email: string) => {
    setIsConnecting(true)
    setError(null)

    try {
      // In production, integrate with Circle's Programmable Wallets API
      // For demo, simulate wallet creation
      await new Promise(resolve => setTimeout(resolve, 1500))

      // Generate deterministic address from email (demo only)
      const encoder = new TextEncoder()
      const data = encoder.encode(email + 'arc-silver-v1')
      const hashBuffer = await crypto.subtle.digest('SHA-256', data)
      const hashArray = Array.from(new Uint8Array(hashBuffer))
      const address = '0x' + hashArray.slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join('')

      setWallet({
        connected: true,
        address,
        chain: 'arc',
        balance: {
          usdc: 1000,
          silver: 0,
        },
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create wallet'
      setError(message)
      console.error('Email wallet error:', err)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  // Disconnect wallet
  const disconnect = useCallback(() => {
    const phantomProvider = getPhantomProvider()
    if (phantomProvider?.isConnected) {
      phantomProvider.disconnect().catch(console.error)
    }

    setWallet({
      connected: false,
      address: null,
      chain: null,
      balance: { usdc: 0, silver: 0 },
    })
    setError(null)
  }, [getPhantomProvider])

  // Switch chain
  const switchChain = useCallback(async (chain: 'solana' | 'arc') => {
    if (chain === 'solana') {
      await connectSolana()
    } else {
      await connectArc()
    }
  }, [connectSolana, connectArc])

  // Update balance manually
  const updateBalance = useCallback((usdc?: number, silver?: number) => {
    setWallet(prev => ({
      ...prev,
      balance: {
        usdc: usdc ?? prev.balance.usdc,
        silver: silver ?? prev.balance.silver,
      },
    }))
  }, [])

  // Auto-reconnect on mount
  useEffect(() => {
    const autoConnect = async () => {
      // Check for existing Phantom connection
      const phantom = getPhantomProvider()
      if (phantom?.isConnected) {
        try {
          await connectSolana()
          return
        } catch {
          // Ignore auto-connect errors
        }
      }

      // Check for existing MetaMask connection
      const ethereum = getEVMProvider()
      if (ethereum?.selectedAddress) {
        try {
          await connectArc()
        } catch {
          // Ignore auto-connect errors
        }
      }
    }

    // Small delay to ensure window is ready
    const timer = setTimeout(autoConnect, 500)
    return () => clearTimeout(timer)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    wallet,
    isConnecting,
    error,
    connectSolana,
    connectArc,
    connectWithEmail,
    disconnect,
    switchChain,
    updateBalance,
  }
}
