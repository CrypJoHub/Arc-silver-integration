'use client'

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import type { WalletState } from '@/lib/types'

// Arc Testnet Configuration
export const ARC_TESTNET = {
  chainId: 1270,
  chainIdHex: '0x4F6',
  name: 'Arc Testnet',
  rpcUrl: 'https://rpc-testnet.arc.network',
  blockExplorer: 'https://testnet.explorer.arc.network',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 6,
  },
}

// Solana Devnet Configuration
export const SOLANA_DEVNET = {
  name: 'Solana Devnet',
  rpcUrl: 'https://api.devnet.solana.com',
  wsUrl: 'wss://api.devnet.solana.com',
  explorer: 'https://explorer.solana.com/?cluster=devnet',
}

interface WalletContextType {
  wallet: WalletState
  isConnecting: boolean
  error: string | null
  connectSolana: () => Promise<void>
  connectArc: () => Promise<void>
  connectWithEmail: (email: string) => Promise<void>
  disconnect: () => void
  switchChain: (chain: 'solana' | 'arc') => Promise<void>
  updateBalance: (usdc?: number, silver?: number) => void
  refreshBalances: () => Promise<void>
}

const WalletContext = createContext<WalletContextType | null>(null)

export function useWalletContext() {
  const context = useContext(WalletContext)
  if (!context) {
    throw new Error('useWalletContext must be used within WalletProvider')
  }
  return context
}

interface WalletProviderProps {
  children: ReactNode
}

export function WalletProvider({ children }: WalletProviderProps) {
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
        // Open Phantom download page if not installed
        window.open('https://phantom.app/', '_blank')
        throw new Error('Phantom wallet not found. Please install Phantom.')
      }

      const response = await provider.connect()
      const publicKey = response.publicKey.toString()

      // Fetch real balance from Solana devnet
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
      const solBalance = (balanceData.result?.value || 0) / 1e9

      // For demo, simulate USDC balance (would query SPL token account in production)
      const usdcBalance = solBalance > 0 ? solBalance * 100 : 1000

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
          throw switchError
        }
      }

      // Get ETH balance (in Arc testnet, this would be USDC balance)
      const balanceHex = await provider.request({
        method: 'eth_getBalance',
        params: [address, 'latest'],
      }) as string
      const balance = parseInt(balanceHex, 16) / 1e18

      // For demo purposes, simulate balances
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
          disconnect()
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

  // Connect with email (Circle Programmable Wallets - simulated)
  const connectWithEmail = useCallback(async (email: string) => {
    setIsConnecting(true)
    setError(null)

    try {
      // In production, this would integrate with Circle's Programmable Wallets API
      // For demo, simulate wallet creation
      await new Promise(resolve => setTimeout(resolve, 1500))

      // Generate deterministic address from email (demo only)
      const hash = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(email + 'arc-silver')
      )
      const hashArray = Array.from(new Uint8Array(hash))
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
      phantomProvider.disconnect()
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

  // Refresh balances from chain
  const refreshBalances = useCallback(async () => {
    if (!wallet.connected || !wallet.address) return

    if (wallet.chain === 'arc') {
      const provider = getEVMProvider()
      if (!provider) return

      try {
        const balanceHex = await provider.request({
          method: 'eth_getBalance',
          params: [wallet.address, 'latest'],
        }) as string
        const balance = parseInt(balanceHex, 16) / 1e18
        
        updateBalance(balance > 0 ? balance * 1000 : wallet.balance.usdc, wallet.balance.silver)
      } catch (err) {
        console.error('Failed to refresh balance:', err)
      }
    }
  }, [wallet, getEVMProvider, updateBalance])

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

    autoConnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <WalletContext.Provider
      value={{
        wallet,
        isConnecting,
        error,
        connectSolana,
        connectArc,
        connectWithEmail,
        disconnect,
        switchChain,
        updateBalance,
        refreshBalances,
      }}
    >
      {children}
    </WalletContext.Provider>
  )
}
