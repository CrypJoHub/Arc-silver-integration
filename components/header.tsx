'use client'

import { useState } from 'react'
import Link from 'next/link'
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
  RefreshCw
} from 'lucide-react'
import type { WalletState } from '@/lib/types'
import { ARC_TESTNET } from '@/lib/contracts'

interface HeaderProps {
  wallet: WalletState
  isConnecting: boolean
  onConnectSolana: () => void
  onConnectArc: () => void
  onConnectEmail: () => void
  onDisconnect: () => void
  onSwitchNetwork?: () => Promise<boolean>
  isCorrectNetwork?: boolean
}

export function Header({
  wallet,
  isConnecting,
  onConnectSolana,
  onConnectArc,
  onConnectEmail,
  onDisconnect,
  onSwitchNetwork,
  isCorrectNetwork = true,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [isSwitching, setIsSwitching] = useState(false)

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
    : `${ARC_TESTNET.blockExplorer}/address/${wallet.address}`

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      {/* Network Warning Banner */}
      {wallet.connected && !isCorrectNetwork && wallet.chain === 'arc' && (
        <div className="bg-destructive/10 border-b border-destructive/20 px-4 py-2">
          <div className="mx-auto max-w-7xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4" />
              <span>Wrong network detected. Please switch to Arc Testnet.</span>
            </div>
            <button 
              type="button"
              onClick={handleSwitchNetwork}
              disabled={isSwitching}
              className="inline-flex items-center gap-2 rounded-md bg-destructive px-3 py-1.5 font-mono text-xs uppercase tracking-wide text-destructive-foreground hover:bg-destructive/90 disabled:opacity-50"
            >
              {isSwitching ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : (
                <RefreshCw className="h-3 w-3" />
              )}
              Switch to Arc Testnet
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-card shadow-soft-md">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-6 w-6 text-accent"
              strokeWidth="1.5"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 3L2 9l10 6 10-6-10-6z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2 17l10 6 10-6"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2 13l10 6 10-6"
              />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="font-mono text-lg font-semibold tracking-tight text-foreground">
              Arc Silver
            </span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Cross-Chain Bridge
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          <Link 
            href="#bridge" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Bridge
          </Link>
          <Link 
            href="#swap" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Swap
          </Link>
          <Link 
            href="#vault" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
          >
            Vault
          </Link>
          <Link 
            href="#proof" 
            className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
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
                  className="gap-2 shadow-soft-sm bg-card hover:shadow-soft-md transition-shadow"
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
                <div className="px-3 py-2">
                  <p className="text-xs text-muted-foreground">Connected to</p>
                  <div className="flex items-center justify-between">
                    <p className="font-medium capitalize">{wallet.chain}</p>
                    {!isCorrectNetwork && wallet.chain === 'arc' && (
                      <span className="text-xs text-destructive">Wrong Network</span>
                    )}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <div className="px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">USDC</span>
                    <span className="font-mono text-sm">
                      ${wallet.balance.usdc.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">ASLV</span>
                    <span className="font-mono text-sm">
                      {wallet.balance.silver.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}g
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
                  onClick={onDisconnect}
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
                <Button className="gap-2 shadow-soft-md" disabled={isConnecting}>
                  <Wallet className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                  </span>
                  <span className="sm:hidden">Connect</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 shadow-soft-lg">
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
                <DropdownMenuItem onClick={onConnectSolana} className="cursor-pointer">
                  <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-[#9945FF]/10 to-[#14F195]/10">
                    <span className="text-[10px] font-bold bg-gradient-to-br from-[#9945FF] to-[#14F195] bg-clip-text text-transparent">SOL</span>
                  </div>
                  <div className="flex flex-col">
                    <span>Phantom</span>
                    <span className="text-[10px] text-muted-foreground">Solana Devnet</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onConnectEmail} className="cursor-pointer">
                  <div className="mr-2 flex h-6 w-6 items-center justify-center rounded-lg bg-muted">
                    <span className="text-[12px]">@</span>
                  </div>
                  <div className="flex flex-col">
                    <span>Email / Social Login</span>
                    <span className="text-[10px] text-muted-foreground">Circle Wallets</span>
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
        <div className="border-t border-border/40 bg-background md:hidden">
          <nav className="flex flex-col p-4 space-y-4">
            <Link 
              href="#bridge" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Bridge
            </Link>
            <Link 
              href="#swap" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Swap
            </Link>
            <Link 
              href="#vault" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Vault
            </Link>
            <Link 
              href="#proof" 
              className="font-mono text-xs font-medium uppercase tracking-wide text-muted-foreground transition-colors hover:text-foreground"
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
