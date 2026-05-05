'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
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

// Phantom provider type
type PhantomProvider = {
  connect: () => Promise<{ publicKey: { toString: () => string } }>
  disconnect: () => Promise<void>
  on: (event: string, callback: () => void) => void
  isConnected: boolean
  publicKey?: { toString: () => string }
}

export interface DualWalletState {
  solana: {
    connected: boolean
    address: string | null
    balance: { usdc: number; sol: number }
  }
  arc: {
    connected: boolean
    address: string | null
    balance: { usdc: number; silver: number }
    isCorrectNetwork: boolean
  }
}

export function useWallet() {
  // Main wallet state - represents the "active" wallet for UI display
  const [wallet, setWallet] = useState<WalletState>({
    connected: false,
    address: null,
    chain: null,
    balance: {
      usdc: 0,
      silver: 0,
    },
  })
  
  // Track BOTH wallets separately for bridging - this is independent of the main wallet state
  const [dualWallet, setDualWallet] = useState<DualWalletState>({
    solana: { connected: false, address: null, balance: { usdc: 0, sol: 0 } },
    arc: { connected: false, address: null, balance: { usdc: 0, silver: 0 }, isCorrectNetwork: false }
  })
  
  const [isConnecting, setIsConnecting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isCorrectNetwork, setIsCorrectNetwork] = useState(true)
  
  const evmListenersAttached = useRef(false)

  // Check if Phantom is installed
  const getPhantomProvider = useCallback((): PhantomProvider | null => {
    if (typeof window === 'undefined') return null
    
    try {
      // Safely access window.solana - some extensions may cause issues
      const win = window as unknown as { solana?: { isPhantom?: boolean } }
      const provider = win.solana
      if (provider?.isPhantom) {
        return provider as unknown as PhantomProvider
      }
    } catch {
      // Extension conflict or other error accessing solana
    }
    return null
  }, [])

  // Check if MetaMask/EVM wallet is installed
  const getEVMProvider = useCallback((): EVMProvider | null => {
    if (typeof window === 'undefined') return null
    
    try {
      // Safely access window.ethereum - some extensions may cause issues
      const win = window as unknown as { ethereum?: EVMProvider }
      return win.ethereum || null
    } catch {
      // Extension conflict or other error accessing ethereum
      return null
    }
  }, [])

  // Check current chain
  const checkNetwork = useCallback(async () => {
    const provider = getEVMProvider()
    if (!provider) return false
    
    try {
      const chainId = await provider.request({ method: 'eth_chainId' }) as string
      // Normalize chain ID comparison - handle different formats
      // MetaMask returns hex string, could be with or without 0x prefix
      const normalizedChainId = chainId.toLowerCase()
      const expectedChainId = ARC_TESTNET.chainIdHex.toLowerCase()
      
      // Also compare as integers to handle format differences
      const currentChainInt = parseInt(chainId, 16)
      const expectedChainInt = ARC_TESTNET.chainId
      
      const correct = normalizedChainId === expectedChainId || currentChainInt === expectedChainInt
      

      
      setIsCorrectNetwork(correct)
      setDualWallet(prev => ({
        ...prev,
        arc: { ...prev.arc, isCorrectNetwork: correct }
      }))
      return correct
    } catch {
      return false
    }
  }, [getEVMProvider])

  // Switch to Arc Network - calls MetaMask to switch/add the network
  const switchToArcNetwork = useCallback(async (): Promise<boolean> => {
    const provider = getEVMProvider()
    
    if (!provider) {
      setError('MetaMask not found. Please install MetaMask.')
      window.open('https://metamask.io/download/', '_blank')
      return false
    }

    try {
      // First try to switch to Arc network
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: ARC_TESTNET.chainIdHex }],
      })
      
      setIsCorrectNetwork(true)
      setDualWallet(prev => ({
        ...prev,
        arc: { ...prev.arc, isCorrectNetwork: true }
      }))
      return true
    } catch (switchError: unknown) {
      const err = switchError as { code?: number; message?: string }
      
      // Error code 4902 means the chain hasn't been added to MetaMask yet
      if (err.code === 4902) {
        try {
          // Add the Arc network to MetaMask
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
          
          setIsCorrectNetwork(true)
          setDualWallet(prev => ({
            ...prev,
            arc: { ...prev.arc, isCorrectNetwork: true }
          }))
          return true
        } catch (addError) {
          setError('Failed to add Arc network to MetaMask. Please try again.')
          return false
        }
      }
      
      // User rejected the switch request
      if (err.code === 4001) {
        setError('Network switch was rejected. Please switch to Arc Testnet manually.')
        return false
      }
      
      setError('Failed to switch network. Please try again.')
      return false
    }
  }, [getEVMProvider])

  // Fetch Arc balances - USDC is native currency on Arc (like ETH on Ethereum)
  const fetchTokenBalances = useCallback(async (address: string, provider: EVMProvider) => {
    let usdcBalance = 0
    let silverBalance = 0

    // USDC is the NATIVE currency on Arc - use eth_getBalance (6 decimals)
    try {
      const nativeBalance = await provider.request({
        method: 'eth_getBalance',
        params: [address, 'latest'],
      }) as string
      if (nativeBalance && nativeBalance !== '0x') {
        const parsed = parseInt(nativeBalance, 16)
        // USDC has 6 decimals as native currency on Arc
        usdcBalance = isNaN(parsed) ? 0 : parsed / 1e6
      }
    } catch {
      // RPC failed - use 0
    }

    // Fetch ASLV token balance (ERC-20)
    const isValidSilverContract = CONTRACT_ADDRESSES.arcSilver !== '0x0000000000000000000000000000000000000000'
    if (isValidSilverContract) {
      try {
        const silverData = `0x70a08231000000000000000000000000${address.slice(2).padStart(64, '0')}`
        const silverResult = await provider.request({
          method: 'eth_call',
          params: [{ to: CONTRACT_ADDRESSES.arcSilver, data: silverData }, 'latest'],
        }) as string
        if (silverResult && silverResult !== '0x') {
          const parsed = parseInt(silverResult, 16)
          silverBalance = isNaN(parsed) ? 0 : parsed / 1e18
        }
      } catch {
        // Contract may not exist or RPC failed - use 0
      }
    }

    return { usdcBalance, silverBalance }
  }, [])

  // Connect to Phantom (Solana) - keeps Arc wallet connected if already connected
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

      // Fetch native SOL balance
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
        solBalance = (balanceData.result?.value || 0) / 1e9 // Convert lamports to SOL
      } catch {
        // Failed to fetch SOL balance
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
      } catch {
        // Failed to fetch SPL token balance
      }

      // Update ONLY the Solana part of dualWallet - preserve Arc connection
      setDualWallet(prev => ({
        ...prev,
        solana: {
          connected: true,
          address: publicKey,
          balance: { usdc: usdcBalance, sol: solBalance }
        }
      }))

      // Update main wallet state to show Solana (but Arc stays connected in dualWallet)
      setWallet(prev => ({
        ...prev,
        connected: true,
        address: publicKey,
        chain: 'solana',
        balance: {
          usdc: usdcBalance,
          silver: prev.balance.silver,
        },
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Solana wallet'
      setError(message)
    } finally {
      setIsConnecting(false)
    }
  }, [getPhantomProvider])

  // Connect to MetaMask/EVM wallet (Arc) - keeps Solana wallet connected if already connected
  const connectArc = useCallback(async () => {
    setIsConnecting(true)
    setError(null)

    try {
      const provider = getEVMProvider()
      
      if (!provider) {
        window.open('https://metamask.io/download/', '_blank')
        throw new Error('MetaMask not found. Please install MetaMask.')
      }

      // Request accounts - this triggers MetaMask popup
      const accounts = await provider.request({ method: 'eth_requestAccounts' }) as string[]
      if (!accounts?.length) {
        throw new Error('No accounts found. Please unlock MetaMask.')
      }
      const address = accounts[0]

      // Check current network - handle various chainId formats from MetaMask
      const chainIdRaw = await provider.request({ method: 'eth_chainId' }) as string
      // MetaMask can return chainId as hex string, number, or decimal string
      let chainIdInt: number
      if (typeof chainIdRaw === 'string' && chainIdRaw.startsWith('0x')) {
        chainIdInt = parseInt(chainIdRaw, 16)
      } else {
        chainIdInt = Number(chainIdRaw)
      }
      
      let onCorrectNetwork = chainIdInt === ARC_TESTNET.chainId
      
      // If not on correct network, prompt to switch
      if (!onCorrectNetwork) {
        const switched = await switchToArcNetwork()
        onCorrectNetwork = switched
      }
      
      setIsCorrectNetwork(onCorrectNetwork)

      // Fetch real balances from APIs
      let usdcBalance = 0
      let silverBalance = 0
      try {
        const [usdcResponse, silverResponse] = await Promise.all([
          fetch(`/api/arc-balance?address=${address}`),
          fetch(`/api/swap?address=${address}`),
        ])
        const usdcData = await usdcResponse.json()
        const silverData = await silverResponse.json()
        if (usdcData.success) usdcBalance = usdcData.balanceUsdc
        if (silverData.success) silverBalance = silverData.silverBalance
      } catch {
        // Failed to fetch balance
      }

      // Update ONLY the Arc part of dualWallet - preserve Solana connection
      setDualWallet(prev => ({
        ...prev,
        arc: {
          connected: true,
          address,
          balance: { usdc: usdcBalance, silver: silverBalance },
          isCorrectNetwork: onCorrectNetwork
        }
      }))

      // Update main wallet state to show Arc (but Solana stays connected in dualWallet)
      setWallet(prev => ({
        ...prev,
        connected: true,
        address,
        chain: 'arc',
        balance: {
          usdc: usdcBalance,
          silver: silverBalance,
        },
      }))

      // Setup listeners only once
      if (!evmListenersAttached.current) {
        evmListenersAttached.current = true
        
        // Listen for account changes
        provider.on('accountsChanged', (newAccounts: unknown) => {
          const accts = newAccounts as string[]
          if (accts.length === 0) {
            // User disconnected Arc wallet
            setDualWallet(prev => ({
              ...prev,
              arc: { connected: false, address: null, balance: { usdc: 0, silver: 0 }, isCorrectNetwork: false }
            }))
            // Only clear main wallet if it was showing Arc
            setWallet(prev => prev.chain === 'arc' ? {
              connected: prev.chain === 'arc' ? false : prev.connected,
              address: prev.chain === 'arc' ? null : prev.address,
              chain: prev.chain === 'arc' ? null : prev.chain,
              balance: { usdc: 0, silver: 0 },
            } : prev)
          } else {
            setDualWallet(prev => ({
              ...prev,
              arc: { ...prev.arc, address: accts[0] }
            }))
            setWallet(prev => prev.chain === 'arc' ? { ...prev, address: accts[0] } : prev)
          }
        })

        // Listen for chain changes
        provider.on('chainChanged', (chainId: unknown) => {
          // Handle various chainId formats from MetaMask
          let chainIdInt: number
          if (typeof chainId === 'string' && chainId.startsWith('0x')) {
            chainIdInt = parseInt(chainId, 16)
          } else {
            chainIdInt = Number(chainId)
          }
          const correct = chainIdInt === ARC_TESTNET.chainId
          
          setIsCorrectNetwork(correct)
          setDualWallet(prev => ({
            ...prev,
            arc: { ...prev.arc, isCorrectNetwork: correct }
          }))
        })
      }

    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Arc wallet'
      setError(message)
    } finally {
      setIsConnecting(false)
    }
  }, [getEVMProvider, switchToArcNetwork, fetchTokenBalances])

  // Connect Privy Solana wallet by address
  const connectPrivySolanaWallet = useCallback(async (solanaAddress: string) => {
    try {
      // Fetch Solana devnet balance
      let solBalance = 0
      let usdcBalance = 0
      
      try {
        // Fetch SOL balance from Solana devnet
        const response = await fetch('https://api.devnet.solana.com', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getBalance',
            params: [solanaAddress],
          }),
        })
        const data = await response.json()
        if (data.result?.value) {
          solBalance = data.result.value / 1e9 // Convert lamports to SOL
        }
      } catch {
        console.error('Failed to fetch Solana devnet balance')
      }
      
      // Update dual wallet state with Solana address and balance
      setDualWallet(prev => ({
        ...prev,
        solana: {
          connected: true,
          address: solanaAddress,
          balance: { usdc: usdcBalance, sol: solBalance }
        }
      }))
    } catch (err) {
      console.error('Failed to connect Privy Solana wallet:', err)
    }
  }, [])

  // Connect Privy embedded wallet by address (EVM/Arc)
  const connectPrivyWallet = useCallback(async (address: string, solanaAddress?: string) => {
    // Also connect Solana wallet if provided
    if (solanaAddress) {
      await connectPrivySolanaWallet(solanaAddress)
    }
    setIsConnecting(true)
    setError(null)

    try {
      // Fetch balances for this address using RPC directly
      let usdcBalance = 0
      let silverBalance = 0

      // Fetch native USDC balance (6 decimals)
      try {
        const response = await fetch(ARC_TESTNET.rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'eth_getBalance',
            params: [address, 'latest'],
          }),
        })
        const data = await response.json()
        if (data.result && data.result !== '0x') {
          const parsed = parseInt(data.result, 16)
          usdcBalance = isNaN(parsed) ? 0 : parsed / 1e6
        }
      } catch {
        // Failed to fetch balance
      }

      // Also fetch from API for silver balance
      try {
        const silverResponse = await fetch(`/api/swap?address=${address}`)
        const silverData = await silverResponse.json()
        if (silverData.success) {
          silverBalance = silverData.silverBalance || 0
        }
      } catch {
        // Failed to fetch silver balance
      }

      setWallet({
        connected: true,
        address,
        chain: 'arc',
        balance: {
          usdc: usdcBalance,
          silver: silverBalance,
        },
      })
      
      setDualWallet(prev => ({
        ...prev,
        arc: {
          connected: true,
          address,
          balance: { usdc: usdcBalance, silver: silverBalance },
          isCorrectNetwork: true
        }
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect Privy wallet'
      setError(message)
    } finally {
      setIsConnecting(false)
    }
  }, [])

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
          usdc: 0,
          silver: 0,
        },
      })
      
      setDualWallet(prev => ({
        ...prev,
        arc: {
          connected: true,
          address,
          balance: { usdc: 0, silver: 0 },
          isCorrectNetwork: true
        }
      }))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create wallet'
      setError(message)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  // Disconnect only the currently active wallet
  const disconnect = useCallback(() => {
    const currentChain = wallet.chain
    
    if (currentChain === 'solana') {
      // Disconnect Solana wallet
      const phantomProvider = getPhantomProvider()
      if (phantomProvider?.isConnected) {
        phantomProvider.disconnect().catch(() => {})
      }
      
      setDualWallet(prev => ({
        ...prev,
        solana: { connected: false, address: null, balance: { usdc: 0, sol: 0 } }
      }))
      
      // If Arc is still connected, switch to it
      if (dualWallet.arc.connected) {
        setWallet({
          connected: true,
          address: dualWallet.arc.address,
          chain: 'arc',
          balance: dualWallet.arc.balance,
        })
      } else {
        setWallet({
          connected: false,
          address: null,
          chain: null,
          balance: { usdc: 0, silver: 0 },
        })
      }
    } else if (currentChain === 'arc') {
      // Disconnect Arc wallet (MetaMask doesn't have a disconnect method)
      setDualWallet(prev => ({
        ...prev,
        arc: { connected: false, address: null, balance: { usdc: 0, silver: 0 }, isCorrectNetwork: false }
      }))
      
      // If Solana is still connected, switch to it
      if (dualWallet.solana.connected) {
        setWallet({
          connected: true,
          address: dualWallet.solana.address,
          chain: 'solana',
          balance: {
            usdc: dualWallet.solana.balance.usdc,
            silver: 0,
          },
        })
      } else {
        setWallet({
          connected: false,
          address: null,
          chain: null,
          balance: { usdc: 0, silver: 0 },
        })
      }
      
      setIsCorrectNetwork(true)
    } else {
      // No wallet connected, reset everything
      setWallet({
        connected: false,
        address: null,
        chain: null,
        balance: { usdc: 0, silver: 0 },
      })
    }
    
    setError(null)
  }, [wallet.chain, dualWallet, getPhantomProvider])

  // Switch chain (switch between showing Solana and Arc in main wallet UI)
  const switchChain = useCallback(async (chain: 'solana' | 'arc') => {
    if (chain === 'solana' && dualWallet.solana.connected) {
      setWallet({
        connected: true,
        address: dualWallet.solana.address,
        chain: 'solana',
        balance: {
          usdc: dualWallet.solana.balance.usdc,
          silver: 0,
        },
      })
    } else if (chain === 'arc' && dualWallet.arc.connected) {
      setWallet({
        connected: true,
        address: dualWallet.arc.address,
        chain: 'arc',
        balance: dualWallet.arc.balance,
      })
    } else if (chain === 'solana') {
      await connectSolana()
    } else {
      await connectArc()
    }
  }, [dualWallet, connectSolana, connectArc])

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

  // Refresh all balances from chain
  const refreshBalances = useCallback(async () => {
    const phantom = getPhantomProvider()
    const ethereum = getEVMProvider()

    // Get current addresses from providers directly to avoid stale state
    const arcAddress = ethereum?.selectedAddress || dualWallet.arc.address
    const solanaAddress = phantom?.publicKey?.toBase58() || dualWallet.solana.address

    // Refresh Arc balances - use APIs for accurate balance from Arc RPC
    if (arcAddress) {
      try {
        // Add a small delay to ensure the transaction is confirmed on chain
        await new Promise(resolve => setTimeout(resolve, 1500))
        
        // Use cache-busting timestamp to get fresh balance
        const timestamp = Date.now()
        const [usdcResponse, silverResponse] = await Promise.all([
          fetch(`/api/arc-balance?address=${arcAddress}&t=${timestamp}`, { cache: 'no-store' }),
          fetch(`/api/swap?address=${arcAddress}&t=${timestamp}`, { cache: 'no-store' }),
        ])
        
        const usdcData = await usdcResponse.json()
        const silverData = await silverResponse.json()
        
        const usdcBalance = usdcData.success ? usdcData.balanceUsdc : 0
        const silverBalance = silverData.success ? silverData.silverBalance : 0
        
        setDualWallet(prev => ({
          ...prev,
          arc: { ...prev.arc, balance: { usdc: usdcBalance, silver: silverBalance } }
        }))
        setWallet(prev => prev.chain === 'arc' ? { ...prev, balance: { usdc: usdcBalance, silver: silverBalance } } : prev)
      } catch {
        // Failed to fetch Arc balance
      }
    }

    // Refresh Solana balances - use address from provider to avoid stale state
    if (phantom?.isConnected && solanaAddress) {
      let usdcBalance = 0
      let solBalance = 0
      
      // Fetch native SOL balance
      try {
        const balanceResponse = await fetch(SOLANA_DEVNET.rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getBalance',
            params: [solanaAddress],
          }),
        })
        const balanceData = await balanceResponse.json()
        solBalance = (balanceData.result?.value || 0) / 1e9
      } catch {
        // Failed to fetch SOL balance
      }
      
      // Fetch USDC balance
      try {
        const tokenResponse = await fetch(SOLANA_DEVNET.rpcUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'getTokenAccountsByOwner',
            params: [
              solanaAddress,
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
      } catch {
        // Failed to fetch
      }
      setDualWallet(prev => ({
        ...prev,
        solana: { ...prev.solana, balance: { usdc: usdcBalance, sol: solBalance } }
      }))
      if (wallet.chain === 'solana') {
        setWallet(prev => ({ ...prev, balance: { ...prev.balance, usdc: usdcBalance } }))
      }
    }
  }, [getEVMProvider, getPhantomProvider, dualWallet, wallet.chain, fetchTokenBalances])

  // Check network on mount and periodically
  useEffect(() => {
    // Delay initial check to let wallet extensions finish injecting
    const timeout = setTimeout(() => {
      checkNetwork()
    }, 100)
    const interval = setInterval(checkNetwork, 5000)
    return () => {
      clearTimeout(timeout)
      clearInterval(interval)
    }
  }, [checkNetwork])

  // Auto-reconnect on mount
  useEffect(() => {
    const autoConnect = async () => {
      // Delay to let wallet extensions finish injecting their providers
      await new Promise(resolve => setTimeout(resolve, 150))
      
      // Try to reconnect both wallets if they were previously connected
      const ethereum = getEVMProvider()
      const phantom = getPhantomProvider()
      
      // Check if MetaMask has a connected account
      if (ethereum?.selectedAddress) {
        try {
          const accounts = await ethereum.request({ method: 'eth_accounts' }) as string[]
          if (accounts?.length > 0) {
            const address = accounts[0]
            const chainIdRaw = await ethereum.request({ method: 'eth_chainId' }) as string
            // Handle various chainId formats from MetaMask
            let chainIdInt: number
            if (typeof chainIdRaw === 'string' && chainIdRaw.startsWith('0x')) {
              chainIdInt = parseInt(chainIdRaw, 16)
            } else {
              chainIdInt = Number(chainIdRaw)
            }
            const onCorrectNetwork = chainIdInt === ARC_TESTNET.chainId
            
            // Fetch real balances from APIs
            let usdcBalance = 0
            let silverBalance = 0
            try {
              const [usdcResponse, silverResponse] = await Promise.all([
                fetch(`/api/arc-balance?address=${address}`),
                fetch(`/api/swap?address=${address}`),
              ])
              const usdcData = await usdcResponse.json()
              const silverData = await silverResponse.json()
              if (usdcData.success) usdcBalance = usdcData.balanceUsdc
              if (silverData.success) silverBalance = silverData.silverBalance
            } catch {
              // Failed to fetch balance
            }
            
            setDualWallet(prev => ({
              ...prev,
              arc: {
                connected: true,
                address,
                balance: { usdc: usdcBalance, silver: silverBalance },
                isCorrectNetwork: onCorrectNetwork
              }
            }))
            
            setWallet({
              connected: true,
              address,
              chain: 'arc',
              balance: { usdc: usdcBalance, silver: silverBalance },
            })
            
            setIsCorrectNetwork(onCorrectNetwork)
          }
        } catch {
          // Ignore auto-connect errors
        }
      }
      
      // Check if Phantom is connected
      if (phantom?.isConnected && phantom?.publicKey) {
        try {
          const publicKey = phantom.publicKey.toString()
          
          // Fetch native SOL balance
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
          } catch {
            // Failed to fetch SOL balance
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
          } catch {
            // Failed to fetch SPL token balance
          }
          
          setDualWallet(prev => ({
            ...prev,
            solana: {
              connected: true,
              address: publicKey,
              balance: { usdc: usdcBalance, sol: solBalance }
            }
          }))
        } catch {
          // Ignore auto-connect errors
        }
      }
    }

    const timer = setTimeout(autoConnect, 500)
    return () => clearTimeout(timer)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return {
    wallet,
    dualWallet,
    isConnecting,
    error,
    isCorrectNetwork,
    connectSolana,
    connectArc,
    connectWithEmail,
    connectPrivyWallet,
    connectPrivySolanaWallet,
    disconnect,
    switchChain,
    updateBalance,
    refreshBalances,
    switchToArcNetwork,
  }
}
