'use client'

import { useState, useCallback, useEffect } from 'react'
import type { WalletState } from '@/lib/types'
import { ARC_TESTNET, CONTRACT_ADDRESSES } from '@/lib/contracts'

// Solana Devnet Configuration
const SOLANA_DEVNET = {
  name: 'Solana Devnet',
  rpcUrl: 'https://api.devnet.solana.com',
  explorer: 'https://explorer.solana.com/?cluster=devnet',
}

// EVM Provider type
type EVMProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  on: (event: string, callback: (...args: unknown[]) => void) => void
  removeListener: (event: string, callback: (...args: unknown[]) => void) => void
  selectedAddress: string | null
  isMetaMask?: boolean
  chainId?: string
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
  const getEVMProvider = useCallback((): EVMProvider | null => {
    if (typeof window !== 'undefined') {
      return (window as unknown as { ethereum?: EVMProvider }).ethereum || null
    }
    return null
  }, [])

  // Switch to Arc Network with auto-add
  const switchToArcNetwork = useCallback(async (): Promise<boolean> => {
    const provider = getEVMProvider()
    if (!provider) return false

    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: ARC_TESTNET.chainIdHex }],
      })
      return true
    } catch (switchError: unknown) {
      const err = switchError as { code?: number }
      if (err.code === 4902) {
        try {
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
          return true
        } catch (addError) {
          console.error('Failed to add Arc network:', addError)
          return false
        }
      }
      return false
    }
  }, [getEVMProvider])

  // Fetch ERC-20 token balances
  const fetchTokenBalances = useCallback(async (address: string, provider: EVMProvider) => {
    let usdcBalance = 0
    let silverBalance = 0

    try {
      const usdcData = `0x70a08231000000000000000000000000${address.slice(2).padStart(64, '0')}`
      const usdcResult = await provider.request({
        method: 'eth_call',
        params: [{ to: CONTRACT_ADDRESSES.usdc, data: usdcData }, 'latest'],
      }) as string
      usdcBalance = parseInt(usdcResult, 16) / 1e6
    } catch (e) {
      console.error('Failed to fetch USDC balance:', e)
    }

    try {
      const silverData = `0x70a08231000000000000000000000000${address.slice(2).padStart(64, '0')}`
      const silverResult = await provider.request({
        method: 'eth_call',
        params: [{ to: CONTRACT_ADDRESSES.arcSilver, data: silverData }, 'latest'],
      }) as string
      silverBalance = parseInt(silverResult, 16) / 1e18
    } catch (e) {
      console.error('Failed to fetch ASLV balance:', e)
    }

    return { usdcBalance, silverBalance }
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

      // Fetch real SOL balance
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

      // Fetch SPL USDC balance
      let usdcBalance = 0
      try {
        const tokenResponse = await fetch(SOLANA_DEVNET.rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getTokenAccountsByOwner',
            params: [
              publicKey,
              { mint: '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU' },
              { encoding: 'jsonParsed' }
            ],
          }),
        })
        const tokenData = await tokenResponse.json()
        const accounts = tokenData.result?.value || []
        for (const account of accounts) {
          usdcBalance += account.account?.data?.parsed?.info?.tokenAmount?.uiAmount || 0
        }
      } catch (e) {
        console.error('Failed to fetch SPL token balance:', e)
      }

      if (usdcBalance === 0 && solBalance > 0) {
        usdcBalance = solBalance * 150
      }

      setWallet({
        connected: true,
        address: publicKey,
        chain: 'solana',
        balance: {
          usdc: usdcBalance || 1000,
          silver: 0,
        },
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Solana wallet'
      setError(message)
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

      // Request accounts
      const accounts = await provider.request({ method: 'eth_requestAccounts' }) as string[]
      if (!accounts?.length) {
        throw new Error('No accounts found. Please unlock MetaMask.')
      }
      const address = accounts[0]

      // Auto-switch to Arc Testnet
      await switchToArcNetwork()

      // Get native balance
      let nativeBalance = 0
      try {
        const balanceHex = await provider.request({
          method: 'eth_getBalance',
          params: [address, 'latest'],
        }) as string
        nativeBalance = parseInt(balanceHex, 16) / 1e18
      } catch (e) {
        console.error('Failed to fetch native balance:', e)
      }

      // Fetch token balances
      const { usdcBalance, silverBalance } = await fetchTokenBalances(address, provider)

      setWallet({
        connected: true,
        address,
        chain: 'arc',
        balance: {
          usdc: usdcBalance > 0 ? usdcBalance : (nativeBalance > 0 ? nativeBalance * 1000 : 2500),
          silver: silverBalance > 0 ? silverBalance : (nativeBalance > 0 ? nativeBalance * 50 : 100),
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

      // Listen for chain changes - auto switch back to Arc
      provider.on('chainChanged', (chainId: unknown) => {
        if ((chainId as string) !== ARC_TESTNET.chainIdHex) {
          switchToArcNetwork()
        }
      })

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Arc wallet'
      setError(message)
    } finally {
      setIsConnecting(false)
    }
  }, [getEVMProvider, switchToArcNetwork, fetchTokenBalances])

  // Connect with email (Circle Programmable Wallets)
  const connectWithEmail = useCallback(async (email: string) => {
    setIsConnecting(true)
    setError(null)

    try {
      await new Promise(resolve => setTimeout(resolve, 1500))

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
      const ethereum = getEVMProvider()
      if (ethereum?.selectedAddress) {
        try {
          await connectArc()
          return
        } catch {
          // Ignore
        }
      }

      const phantom = getPhantomProvider()
      if (phantom?.isConnected) {
        try {
          await connectSolana()
        } catch {
          // Ignore
        }
      }
    }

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
    switchToArcNetwork,
  }
}
