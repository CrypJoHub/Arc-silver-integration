'use client'

import { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2, Mail, Wallet } from 'lucide-react'

interface WalletModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConnectSolana: () => void
  onConnectArc: () => void
  onConnectEmail: (email: string) => void
  isConnecting: boolean
}

export function WalletModal({
  open,
  onOpenChange,
  onConnectSolana,
  onConnectArc,
  onConnectEmail,
  isConnecting,
}: WalletModalProps) {
  const [showEmailForm, setShowEmailForm] = useState(false)
  const [email, setEmail] = useState('')

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (email.trim()) {
      onConnectEmail(email.trim())
    }
  }

  const handleConnectWallet = (type: 'solana' | 'arc') => {
    if (type === 'solana') {
      onConnectSolana()
    } else {
      onConnectArc()
    }
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Connect Wallet
          </DialogTitle>
          <DialogDescription>
            Choose how you want to connect to Dominion Silver
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          {!showEmailForm ? (
            <>
              {/* Crypto Wallets */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Crypto Wallets
                </p>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-14"
                  onClick={() => handleConnectWallet('solana')}
                  disabled={isConnecting}
                >
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195] flex items-center justify-center">
                    <span className="text-xs font-bold text-white">S</span>
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Solana Wallet</p>
                    <p className="text-xs text-muted-foreground">Phantom, Solflare, etc.</p>
                  </div>
                  {isConnecting && <Loader2 className="ml-auto h-4 w-4 animate-spin" />}
                </Button>

                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-14"
                  onClick={() => handleConnectWallet('arc')}
                  disabled={isConnecting}
                >
                  <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center">
                    <span className="text-xs font-bold text-accent-foreground">A</span>
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Arc Wallet</p>
                    <p className="text-xs text-muted-foreground">MetaMask, WalletConnect</p>
                  </div>
                  {isConnecting && <Loader2 className="ml-auto h-4 w-4 animate-spin" />}
                </Button>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Or continue with
                  </span>
                </div>
              </div>

              {/* Social Login */}
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Programmable Wallet
                </p>
                <Button
                  variant="outline"
                  className="w-full justify-start gap-3 h-14"
                  onClick={() => setShowEmailForm(true)}
                  disabled={isConnecting}
                >
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Mail className="h-4 w-4 text-primary" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium">Email / Social Login</p>
                    <p className="text-xs text-muted-foreground">
                      Powered by Circle Programmable Wallets
                    </p>
                  </div>
                </Button>
              </div>

              <p className="text-center text-xs text-muted-foreground pt-2">
                By connecting, you agree to our Terms of Service and Privacy Policy
              </p>
            </>
          ) : (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowEmailForm(false)}
                className="mb-2"
              >
                Back to wallet options
              </Button>

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isConnecting}
                />
                <p className="text-xs text-muted-foreground">
                  We&apos;ll create a secure programmable wallet for you
                </p>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isConnecting || !email.trim()}
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating wallet...
                  </>
                ) : (
                  'Continue with Email'
                )}
              </Button>

              <p className="text-center text-xs text-muted-foreground">
                Powered by Circle Programmable Wallets for a Web2-style experience
              </p>
            </form>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
