'use client'

import React, { useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePrivy, useWallets } from '@privy-io/react-auth'
import { useWallets as useSolanaWallets } from '@privy-io/react-auth/solana'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { 
  Menu, 
  X, 
  Wallet, 
  ChevronDown, 
  LogOut,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  RefreshCw,
  Mail
} from 'lucide-react'
import type { WalletState } from '@/lib/types'
import { ARC_TESTNET } from '@/lib/contracts'
import type { DualWalletState } from '@/hooks/use-wallet'

interface HeaderProps {
  wallet: WalletState
  dualWallet: DualWalletState
  isConnecting: boolean
  onConnectSolana: () => void
  onConnectArc: () => void
  onConnectPrivyWallet?: (evmAddress: string, solanaAddress?: string) => Promise<void>
  onDisconnect: () => void
  onSwitchChain: (chain: 'solana' | 'arc') => void
  onSwitchNetwork?: () => Promise<boolean>
  isCorrectNetwork?: boolean
}

export function Header({
  wallet,
  dualWallet,
  isConnecting,
  onConnectSolana,
  onConnectArc,
  onConnectPrivyWallet,
  onDisconnect,
  onSwitchChain,
  onSwitchNetwork,
  isCorrectNetwork = true,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)
  
  // Privy integration
  const { login: privyLogin, logout: privyLogout, ready: privyReady, authenticated: privyAuthenticated, user: privyUser } = usePrivy()
  const { wallets: privyEvmWallets } = useWallets()
  const { wallets: privySolanaWallets } = useSolanaWallets()
  const isCreatingWalletRef = useRef(false)
  
  // Generate deterministic wallet address from email
  const generateWalletFromEmail = useCallback(async (email: string): Promise<string> => {
    const encoder = new TextEncoder()
    const data = encoder.encode(email + 'arc-silver-privy-v1')
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return '0x' + hashArray.slice(0, 20).map(b => b.toString(16).padStart(2, '0')).join('')
  }, [])
  
  // Generate deterministic Solana address from identifier
  const generateSolanaAddressFromEmail = useCallback(async (email: string): Promise<string> => {
    const encoder = new TextEncoder()
    const data = encoder.encode(email + 'arc-silver-privy-solana-v1')
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    // Generate a base58-like address for Solana (simplified)
    const base58Chars = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
    let solanaAddr = ''
    for (let i = 0; i < 44; i++) {
      solanaAddr += base58Chars[hashArray[i % hashArray.length] % base58Chars.length]
    }
    return solanaAddr
  }, [])

  // Handle Privy wallet connection when user authenticates
  const handlePrivyConnect = useCallback(async () => {
    if (!privyReady) return
    
    // If already authenticated
    if (privyAuthenticated) {
      // Get EVM wallet from useWallets hook (returns EVM wallets)
      const evmWallet = privyEvmWallets.find(w => w.walletClientType === 'privy')
      // Get Solana wallet from useSolanaWallets hook (separate hook for Solana)
      const solanaWallet = privySolanaWallets.length > 0 ? privySolanaWallets[0] : null
      
      // Connect EVM wallet if available
      if (evmWallet?.address && onConnectPrivyWallet) {
        await onConnectPrivyWallet(evmWallet.address, solanaWallet?.address)
        return
      }
      
      // Check for any EVM wallet
      if (privyEvmWallets.length > 0) {
        const firstWallet = privyEvmWallets[0]
        if (firstWallet.address && onConnectPrivyWallet) {
          await onConnectPrivyWallet(firstWallet.address, solanaWallet?.address)
          return
        }
      }
      
      // No embedded wallets available - generate deterministic addresses from user identifier
      // This handles cases where embedded wallet iframe cannot load (CSP restrictions)
      const userEmail = privyUser?.email?.address
      const googleEmail = privyUser?.google?.email
      const twitterUsername = privyUser?.twitter?.username
      const identifier = userEmail || googleEmail || (twitterUsername ? `twitter:${twitterUsername}` : null)
      
      if (identifier) {
        isCreatingWalletRef.current = true
        try {
          const evmAddress = await generateWalletFromEmail(identifier)
          const solanaAddress = await generateSolanaAddressFromEmail(identifier)
          if (onConnectPrivyWallet) {
            await onConnectPrivyWallet(evmAddress, solanaAddress)
          }
        } catch (err) {
          console.error('Failed to generate wallets:', err)
        } finally {
          isCreatingWalletRef.current = false
        }
      }
    } else {
      // Not authenticated, trigger login
      privyLogin()
    }
  }, [privyReady, privyAuthenticated, privyEvmWallets, privySolanaWallets, privyUser, privyLogin, onConnectPrivyWallet, generateWalletFromEmail, generateSolanaAddressFromEmail])
  
  // Auto-connect Privy wallet when authentication state changes
  React.useEffect(() => {
    if (privyAuthenticated && !wallet.connected && !isCreatingWalletRef.current) {
      handlePrivyConnect()
    }
  }, [privyAuthenticated, privyEvmWallets, privySolanaWallets, privyUser, wallet.connected, handlePrivyConnect])
  
  // Handle full disconnect - logout from Privy and disconnect wallet
  const handleFullDisconnect = useCallback(async () => {
    // First disconnect the wallet state
    onDisconnect()
    
    // Then logout from Privy if authenticated
    if (privyAuthenticated) {
      try {
        await privyLogout()
      } catch (err) {
        console.error('Failed to logout from Privy:', err)
      }
    }
  }, [onDisconnect, privyAuthenticated, privyLogout])

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  const copyAddress = async () => {
    if (wallet.address) {
      await navigator.clipboard.writeText(wallet.address)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const handleSwitchNetwork = async () => {
    if (!onSwitchNetwork) return
    
    setIsSwitching(true)
    
    try {
      await onSwitchNetwork()
    } catch {
      // User rejected or error occurred
    } finally {
      setIsSwitching(false)
    }
  }

  const explorerUrl = wallet.chain === 'solana'
    ? `https://explorer.solana.com/address/${wallet.address}?cluster=devnet`
    : `https://testnet.arcscan.app/address/${wallet.address}`

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur-md safe-area-top">
      {/* Network Warning Banner */}
      {wallet.connected && !isCorrectNetwork && wallet.chain === 'arc' && (
        <div className="bg-destructive/10 border-b border-destructive/20 px-3 sm:px-4 py-2">
          <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-destructive">
              <AlertTriangle className="h-3.5 sm:h-4 w-3.5 sm:w-4 flex-shrink-0" />
              <span>Wrong network. Switch to Arc Testnet.</span>
            </div>
            <button 
              type="button"
              onClick={handleSwitchNetwork}
              disabled={isSwitching}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-md bg-destructive px-2.5 sm:px-3 py-1 sm:py-1.5 font-mono text-[10px] sm:text-xs uppercase tracking-wide text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50 whitespace-nowrap"
            >
              {isSwitching ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              <span className="hidden xs:inline">Switch to</span> Arc Testnet
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          <Image
            src="/images/arc-logo.jpeg"
            alt="Arc"
            width={120}
            height={40}
            className="h-8 sm:h-10 w-auto object-contain"
            priority
          />
          <span className="font-mono text-[8px] sm:text-[10px] uppercase tracking-widest text-gray-500 hidden xs:block">
            Silver
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          <Link 
            href="#bridge" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
          >
            Bridge
          </Link>
          <Link 
            href="#swap" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
          >
            Swap
          </Link>
          <Link 
            href="#vault" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
          >
            Vault
          </Link>
          <Link 
            href="#proof" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
          >
            Reserves
          </Link>
        </nav>

        {/* Wallet Connection */}
        <div className="flex items-center gap-4">
          {wallet.connected ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  className="gap-2 bg-white border-gray-200 hover:bg-gray-50 text-gray-900 transition-all"
                >
                  <div className="flex h-2 w-2 items-center justify-center">
                    <span className={`absolute h-2 w-2 animate-ping rounded-full ${isCorrectNetwork ? 'bg-success' : 'bg-destructive'} opacity-75`} />
                    <span className={`relative h-2 w-2 rounded-full ${isCorrectNetwork ? 'bg-success' : 'bg-destructive'}`} />
                  </div>
                  <span className="hidden sm:inline">
                    {wallet.chain === 'solana' ? 'Solana' : 'Arc'}
                  </span>
                  <span className="font-mono text-xs">
                    {truncateAddress(wallet.address!)}
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 shadow-soft-lg">
                {/* Wallet Status */}
                <div className="px-3 py-2 space-y-2">
                  <p className="text-xs text-muted-foreground">Wallets</p>
                  
                  {/* Solana Status */}
                  <div 
                    className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${
                      wallet.chain === 'solana' ? 'bg-muted' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => {
                      if (dualWallet.solana.connected) {
                        onSwitchChain('solana')
                      } else {
                        onConnectSolana()
                      }
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
                        <span className="text-[9px] font-bold text-white">S</span>
                      </div>
                      <span className="text-sm font-medium">Solana</span>
                      {!dualWallet.solana.connected && (
                        <span className="text-[10px] text-muted-foreground">(Click to connect)</span>
                      )}
                    </div>
                    <span className={`h-2 w-2 rounded-full ${dualWallet.solana.connected ? 'bg-green-500' : 'bg-muted-foreground/30'}`} />
                  </div>
                  
                  {/* Arc Status */}
                  <div 
                    className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${
                      wallet.chain === 'arc' ? 'bg-muted' : 'hover:bg-muted/50'
                    }`}
                    onClick={() => {
                      if (dualWallet.arc.connected) {
                        onSwitchChain('arc')
                      } else {
                        onConnectArc()
                      }
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div className="h-5 w-5 rounded-full bg-accent flex items-center justify-center">
                        <span className="text-[9px] font-bold text-accent-foreground">A</span>
                      </div>
                      <span className="text-sm font-medium">Arc</span>
                      {!dualWallet.arc.connected && (
                        <span className="text-[10px] text-muted-foreground">(Click to connect)</span>
                      )}
                      {dualWallet.arc.connected && !dualWallet.arc.isCorrectNetwork && (
                        <span className="text-[10px] text-amber-600">(Wrong Network)</span>
                      )}
                    </div>
                    <span className={`h-2 w-2 rounded-full ${
                      dualWallet.arc.connected 
                        ? (dualWallet.arc.isCorrectNetwork ? 'bg-green-500' : 'bg-amber-500')
                        : 'bg-muted-foreground/30'
                    }`} />
                  </div>
                </div>
                <DropdownMenuSeparator />
                <div className="px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">USDC</span>
                    <span className="font-mono text-sm">
                      ${(wallet.balance?.usdc ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">AGRC</span>
                    <span className="font-mono text-sm">
                      {(wallet.balance?.silver ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}g
                    </span>
                  </div>
                </div>
                <DropdownMenuSeparator />
                {!isCorrectNetwork && wallet.chain === 'arc' && onSwitchNetwork && (
                  <>
                    <DropdownMenuItem 
                      onSelect={(e) => {
                        e.preventDefault()
                        handleSwitchNetwork()
                      }}
                      className="cursor-pointer text-accent font-mono text-xs"
                      disabled={isSwitching}
                    >
                      <RefreshCw className={`mr-2 h-4 w-4 ${isSwitching ? 'animate-spin' : ''}`} />
                      Switch to Arc Testnet
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem onClick={copyAddress} className="cursor-pointer">
                  {copied ? (
                    <Check className="mr-2 h-4 w-4 text-success" />
                  ) : (
                    <Copy className="mr-2 h-4 w-4" />
                  )}
                  Copy Address
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <a 
                    href={explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cursor-pointer"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    View on Explorer
                  </a>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handleFullDisconnect}
                  className="cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Disconnect
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-2 bg-gray-900 hover:bg-gray-800 text-white transition-all" disabled={isConnecting}>
                  <Wallet className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                  </span>
                  <span className="sm:hidden">Connect</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 shadow-soft-lg">
                <DropdownMenuItem onClick={onConnectSolana} className="cursor-pointer">
                  <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#9945FF]/10 to-[#14F195]/10">
                    <span className="text-[10px] font-bold bg-gradient-to-br from-[#9945FF] to-[#14F195] bg-clip-text text-transparent">SOL</span>
                  </div>
                  <div className="flex flex-col">
                    <span>Phantom</span>
                    <span className="text-[10px] text-muted-foreground">Solana Devnet</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onConnectArc} className="cursor-pointer">
                  <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-[#F6851B]/10">
                    <svg className="h-4 w-4" viewBox="0 0 35 33" fill="none">
                      <path d="M32.9582 1L19.8241 10.7183L22.2665 4.99099L32.9582 1Z" fill="#E17726"/>
                      <path d="M2.04102 1L15.0511 10.809L12.7327 4.99098L2.04102 1Z" fill="#E27625"/>
                      <path d="M28.2295 23.5334L24.7345 28.872L32.2167 30.9323L34.3611 23.6501L28.2295 23.5334Z" fill="#E27625"/>
                      <path d="M0.650391 23.6501L2.78281 30.9323L10.2651 28.872L6.77006 23.5334L0.650391 23.6501Z" fill="#E27625"/>
                      <path d="M9.94531 14.5149L7.87891 17.6507L15.2192 17.9839L14.9662 9.96582L9.94531 14.5149Z" fill="#E27625"/>
                      <path d="M25.0547 14.5149L19.9538 9.87549L19.8242 17.9839L27.1205 17.6507L25.0547 14.5149Z" fill="#E27625"/>
                      <path d="M10.2656 28.872L14.7645 26.6951L10.8711 23.7012L10.2656 28.872Z" fill="#E27625"/>
                      <path d="M20.2344 26.6951L24.7333 28.872L24.1278 23.7012L20.2344 26.6951Z" fill="#E27625"/>
                    </svg>
                  </div>
                  <div className="flex flex-col">
                    <span>MetaMask</span>
                    <span className="text-[10px] text-muted-foreground">Arc Network</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onClick={handlePrivyConnect} 
                  className="cursor-pointer"
                  disabled={!privyReady}
                >
                  <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-lime-500/10">
                    <Mail className="h-4 w-4 text-lime-600" />
                  </div>
                  <div className="flex flex-col">
                    <span>Privy</span>
                    <span className="text-[10px] text-muted-foreground">Email, Social, or Wallet</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          {/* Mobile menu button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-gray-200 bg-white md:hidden">
          <nav className="flex flex-col p-4 space-y-4">
            <Link 
              href="#bridge" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              Bridge
            </Link>
            <Link 
              href="#swap" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              Swap
            </Link>
            <Link 
              href="#vault" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              Vault
            </Link>
            <Link 
              href="#proof" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-gray-500 transition-colors hover:text-gray-900"
              onClick={() => setMobileMenuOpen(false)}
            >
              Reserves
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
