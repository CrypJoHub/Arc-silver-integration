'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  ArrowDown, 
  Loader2, 
  CheckCircle2, 
  Clock, 
  Shield,
  Zap,
  ArrowRight
} from 'lucide-react'
import type { WalletState, BridgeTransaction, BridgeQuote } from '@/lib/types'

interface BridgeWidgetProps {
  wallet: WalletState
  isLoading: boolean
  currentTransaction: BridgeTransaction | null
  onGetQuote: (amount: number) => Promise<BridgeQuote>
  onInitiateBridge: (amount: number, sourceAddress: string, destinationAddress: string) => Promise<BridgeTransaction>
  onClearTransaction: () => void
}

export function BridgeWidget({
  wallet,
  isLoading,
  currentTransaction,
  onGetQuote,
  onInitiateBridge,
  onClearTransaction,
}: BridgeWidgetProps) {
  const [amount, setAmount] = useState('')
  const [quote, setQuote] = useState<BridgeQuote | null>(null)
  const [isQuoting, setIsQuoting] = useState(false)
  const [destinationAddress, setDestinationAddress] = useState('')

  // Get quote when amount changes
  useEffect(() => {
    const fetchQuote = async () => {
      const numAmount = parseFloat(amount)
      if (isNaN(numAmount) || numAmount <= 0) {
        setQuote(null)
        return
      }

      setIsQuoting(true)
      try {
        const newQuote = await onGetQuote(numAmount)
        setQuote(newQuote)
      } catch (error) {
        console.error('Failed to get quote:', error)
        setQuote(null)
      } finally {
        setIsQuoting(false)
      }
    }

    const debounce = setTimeout(fetchQuote, 300)
    return () => clearTimeout(debounce)
  }, [amount, onGetQuote])

  const handleBridge = async () => {
    if (!wallet.connected || !wallet.address || !quote) return

    const targetAddress = destinationAddress || wallet.address
    await onInitiateBridge(quote.inputAmount, wallet.address, targetAddress)
  }

  const setMaxAmount = () => {
    setAmount(wallet.balance.usdc.toFixed(2))
  }

  const getStatusColor = (status: BridgeTransaction['status']) => {
    switch (status) {
      case 'completed': return 'text-success'
      case 'failed': return 'text-destructive'
      case 'attesting': return 'text-accent'
      default: return 'text-primary'
    }
  }

  const getStatusIcon = (status: BridgeTransaction['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="h-5 w-5" />
      case 'failed': return <Clock className="h-5 w-5" />
      case 'attesting': return <Shield className="h-5 w-5 animate-pulse" />
      default: return <Loader2 className="h-5 w-5 animate-spin" />
    }
  }

  return (
    <Card id="bridge" className="overflow-hidden border-border/50 bg-card/50 backdrop-blur">
      <CardHeader className="border-b border-border/50 bg-gradient-to-r from-[#9945FF]/10 via-transparent to-accent/10">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195]">
                <ArrowRight className="h-4 w-4 text-white" />
              </div>
              Bridge from Solana
            </CardTitle>
            <CardDescription className="mt-1">
              Transfer USDC via Circle CCTP
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-muted/50 px-3 py-1.5">
            <Zap className="h-3.5 w-3.5 text-accent" />
            <span className="text-xs font-medium text-muted-foreground">
              ~60s transfer
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Active Transaction */}
        {currentTransaction && currentTransaction.status !== 'completed' && (
          <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Bridge in Progress</span>
              <div className={`flex items-center gap-2 ${getStatusColor(currentTransaction.status)}`}>
                {getStatusIcon(currentTransaction.status)}
                <span className="text-sm capitalize">{currentTransaction.status}</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Amount</span>
                <span className="font-mono">${currentTransaction.amount.toFixed(2)} USDC</span>
              </div>
              
              {/* Progress Steps */}
              <div className="flex items-center gap-2 pt-2">
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  currentTransaction.txHashSource 
                    ? 'bg-success text-success-foreground' 
                    : 'bg-primary text-primary-foreground animate-pulse'
                }`}>
                  1
                </div>
                <div className={`h-0.5 flex-1 ${
                  currentTransaction.txHashSource ? 'bg-success' : 'bg-muted'
                }`} />
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  currentTransaction.attestationHash 
                    ? 'bg-success text-success-foreground' 
                    : currentTransaction.status === 'attesting'
                      ? 'bg-accent text-accent-foreground animate-pulse'
                      : 'bg-muted text-muted-foreground'
                }`}>
                  2
                </div>
                <div className={`h-0.5 flex-1 ${
                  currentTransaction.attestationHash ? 'bg-success' : 'bg-muted'
                }`} />
                <div className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                  currentTransaction.status === 'completed' 
                    ? 'bg-success text-success-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  3
                </div>
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>Burn on Solana</span>
                <span>Circle Attestation</span>
                <span>Mint on Arc</span>
              </div>
            </div>
          </div>
        )}

        {/* Completed Transaction */}
        {currentTransaction?.status === 'completed' && (
          <div className="rounded-lg border border-success/30 bg-success/5 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-medium">Bridge Complete!</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {((currentTransaction.completedAt! - currentTransaction.timestamp) / 1000).toFixed(1)}s
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              ${currentTransaction.amount.toFixed(2)} USDC has been bridged to Arc
            </p>
            <Button variant="outline" size="sm" onClick={onClearTransaction}>
              New Bridge
            </Button>
          </div>
        )}

        {/* Bridge Form */}
        {(!currentTransaction || currentTransaction.status === 'completed' || currentTransaction.status === 'failed') && (
          <>
            {/* From Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">From</span>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                  <span className="text-sm font-medium">Solana</span>
                </div>
              </div>
              
              <div className="relative">
                <Input
                  type="number"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-14 border-border/50 bg-muted/30 pr-24 text-xl font-medium tabular-nums"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 px-2 text-xs"
                    onClick={setMaxAmount}
                    disabled={!wallet.connected}
                  >
                    MAX
                  </Button>
                  <span className="text-sm font-medium">USDC</span>
                </div>
              </div>
              
              {wallet.connected && (
                <p className="text-xs text-muted-foreground">
                  Balance: ${wallet.balance.usdc.toLocaleString(undefined, { minimumFractionDigits: 2 })} USDC
                </p>
              )}
            </div>

            {/* Arrow */}
            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border/50 bg-muted/30">
                <ArrowDown className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>

            {/* To Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">To</span>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-accent" />
                  <span className="text-sm font-medium">Arc</span>
                </div>
              </div>
              
              <div className="rounded-lg border border-border/50 bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xl font-medium tabular-nums">
                    {isQuoting ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : quote ? (
                      `${quote.outputAmount.toFixed(2)}`
                    ) : (
                      '0.00'
                    )}
                  </span>
                  <span className="text-sm font-medium">USDC</span>
                </div>
              </div>

              {/* Destination Address */}
              <Input
                placeholder="Destination address (optional, defaults to connected wallet)"
                value={destinationAddress}
                onChange={(e) => setDestinationAddress(e.target.value)}
                className="border-border/50 bg-muted/30 text-sm font-mono"
              />
            </div>

            {/* Quote Details */}
            {quote && (
              <div className="rounded-lg border border-border/30 bg-muted/20 p-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Bridge Fee</span>
                  <span className="font-mono">${quote.fee.toFixed(4)} (0.1%)</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Estimated Time</span>
                  <span>~{quote.estimatedTime}s</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Route</span>
                  <span className="text-xs">{quote.route.join(' → ')}</span>
                </div>
              </div>
            )}

            {/* Bridge Button */}
            <Button
              className="w-full h-12 text-base font-medium"
              disabled={!wallet.connected || !quote || isLoading || parseFloat(amount) > wallet.balance.usdc}
              onClick={handleBridge}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Bridging...
                </>
              ) : !wallet.connected ? (
                'Connect Wallet'
              ) : !amount || parseFloat(amount) <= 0 ? (
                'Enter Amount'
              ) : parseFloat(amount) > wallet.balance.usdc ? (
                'Insufficient Balance'
              ) : (
                'Bridge to Arc'
              )}
            </Button>

            {/* Security Badge */}
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              <span>Secured by Circle CCTP</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
