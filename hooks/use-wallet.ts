'use client'

import { useState, useCallback } from 'react'
import type { WalletState } from '@/lib/types'

// Simulated wallet state for demo
// In production, this would integrate with Circle Programmable Wallets
// and/or standard wallet adapters (Phantom for Solana, MetaMask for Arc)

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

  const connectSolana = useCallback(async () => {
    setIsConnecting(true)
    setError(null)
    
    try {
      // Simulate wallet connection delay
      await new Promise(resolve => setTimeout(resolve, 800))
      
      // Generate mock Solana address
      const mockAddress = Array.from({ length: 44 }, () => 
        'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789'[
          Math.floor(Math.random() * 58)
        ]
      ).join('')

      setWallet({
        connected: true,
        address: mockAddress,
        chain: 'solana',
        balance: {
          usdc: 5000 + Math.random() * 10000,
          silver: 0,
        },
      })
    } catch (err) {
      setError('Failed to connect Solana wallet')
      console.error(err)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  const connectArc = useCallback(async () => {
    setIsConnecting(true)
    setError(null)
    
    try {
      // Simulate wallet connection delay
      await new Promise(resolve => setTimeout(resolve, 800))
      
      // Generate mock EVM address for Arc
      const mockAddress = `0x${Array.from({ length: 40 }, () => 
        '0123456789abcdef'[Math.floor(Math.random() * 16)]
      ).join('')}`

      setWallet({
        connected: true,
        address: mockAddress,
        chain: 'arc',
        balance: {
          usdc: 2500 + Math.random() * 5000,
          silver: 50 + Math.random() * 200,
        },
      })
    } catch (err) {
      setError('Failed to connect Arc wallet')
      console.error(err)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  const connectWithEmail = useCallback(async (email: string) => {
    setIsConnecting(true)
    setError(null)
    
    try {
      // Simulate Circle Programmable Wallet creation
      await new Promise(resolve => setTimeout(resolve, 1200))
      
      // Generate mock addresses for both chains
      const arcAddress = `0x${Array.from({ length: 40 }, () => 
        '0123456789abcdef'[Math.floor(Math.random() * 16)]
      ).join('')}`

      setWallet({
        connected: true,
        address: arcAddress,
        chain: 'arc',
        balance: {
          usdc: 1000,
          silver: 0,
        },
      })
    } catch (err) {
      setError('Failed to create programmable wallet')
      console.error(err)
    } finally {
      setIsConnecting(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    setWallet({
      connected: false,
      address: null,
      chain: null,
      balance: {
        usdc: 0,
        silver: 0,
      },
    })
    setError(null)
  }, [])

  const switchChain = useCallback(async (chain: 'solana' | 'arc') => {
    if (!wallet.connected) return
    
    setIsConnecting(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 500))
      
      if (chain === 'solana') {
        const mockAddress = Array.from({ length: 44 }, () => 
          'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789'[
            Math.floor(Math.random() * 58)
          ]
        ).join('')
        
        setWallet(prev => ({
          ...prev,
          address: mockAddress,
          chain: 'solana',
          balance: {
            usdc: prev.balance.usdc,
            silver: 0,
          },
        }))
      } else {
        const mockAddress = `0x${Array.from({ length: 40 }, () => 
          '0123456789abcdef'[Math.floor(Math.random() * 16)]
        ).join('')}`
        
        setWallet(prev => ({
          ...prev,
          address: mockAddress,
          chain: 'arc',
        }))
      }
    } finally {
      setIsConnecting(false)
    }
  }, [wallet.connected])

  const updateBalance = useCallback((usdc?: number, silver?: number) => {
    setWallet(prev => ({
      ...prev,
      balance: {
        usdc: usdc ?? prev.balance.usdc,
        silver: silver ?? prev.balance.silver,
      },
    }))
  }, [])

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
