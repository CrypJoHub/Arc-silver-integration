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
  Check
} from 'lucide-react'
import type { WalletState } from '@/lib/types'

interface HeaderProps {
  wallet: WalletState
  isConnecting: boolean
  onConnectSolana: () => void
  onConnectArc: () => void
  onConnectEmail: () => void
  onDisconnect: () => void
}

export function Header({
  wallet,
  isConnecting,
  onConnectSolana,
  onConnectArc,
  onConnectEmail,
  onDisconnect,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [copied, setCopied] = useState(false)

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

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-accent/20 ring-1 ring-primary/30">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-6 w-6 text-primary"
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
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Dominion Silver
            </span>
            <span className="text-xs text-muted-foreground">
              Cross-Chain Bridge
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-8 md:flex">
          <Link 
            href="#bridge" 
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Bridge
          </Link>
          <Link 
            href="#swap" 
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Swap
          </Link>
          <Link 
            href="#vault" 
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Vault
          </Link>
          <Link 
            href="#proof" 
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Proof of Reserve
          </Link>
        </nav>

        {/* Wallet Connection */}
        <div className="flex items-center gap-4">
          {wallet.connected ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="outline" 
                  className="gap-2 border-primary/30 bg-primary/5 hover:bg-primary/10"
                >
                  <div className="flex h-2 w-2 items-center justify-center">
                    <span className="absolute h-2 w-2 animate-ping rounded-full bg-success opacity-75" />
                    <span className="relative h-2 w-2 rounded-full bg-success" />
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
              <DropdownMenuContent align="end" className="w-64">
                <div className="px-3 py-2">
                  <p className="text-xs text-muted-foreground">Connected to</p>
                  <p className="font-medium capitalize">{wallet.chain}</p>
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
                    <span className="text-xs text-muted-foreground">DSLV</span>
                    <span className="font-mono text-sm">
                      {wallet.balance.silver.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}g
                    </span>
                  </div>
                </div>
                <DropdownMenuSeparator />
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
                    href={`https://explorer.${wallet.chain}.io/address/${wallet.address}`}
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
                <Button className="gap-2" disabled={isConnecting}>
                  <Wallet className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                  </span>
                  <span className="sm:hidden">Connect</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={onConnectSolana} className="cursor-pointer">
                  <div className="mr-2 flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]">
                    <span className="text-[10px] font-bold text-white">S</span>
                  </div>
                  Solana Wallet
                </DropdownMenuItem>
                <DropdownMenuItem onClick={onConnectArc} className="cursor-pointer">
                  <div className="mr-2 flex h-5 w-5 items-center justify-center rounded-full bg-accent">
                    <span className="text-[10px] font-bold text-accent-foreground">A</span>
                  </div>
                  Arc Wallet
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onConnectEmail} className="cursor-pointer">
                  <div className="mr-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary/20">
                    <span className="text-[10px]">@</span>
                  </div>
                  Email / Social Login
                  <span className="ml-auto text-[10px] text-muted-foreground">Web2</span>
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
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Bridge
            </Link>
            <Link 
              href="#swap" 
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Swap
            </Link>
            <Link 
              href="#vault" 
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Vault
            </Link>
            <Link 
              href="#proof" 
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => setMobileMenuOpen(false)}
            >
              Proof of Reserve
            </Link>
          </nav>
        </div>
      )}
    </header>
  )
}
