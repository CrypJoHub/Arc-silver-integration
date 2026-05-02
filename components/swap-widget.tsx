'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  ArrowUpDown, 
  Loader2, 
  CheckCircle2, 
  Zap,
  Info
} from 'lucide-react'
import type { WalletState, SwapTransaction } from '@/lib/types'

interface SwapWidgetProps {
  wallet: WalletState
  pricePerGram: number
  isLoading: boolean
  awaitingApproval?: boolean
  currentSwap: SwapTransaction | null
  onCalculateSilver: (usdcAmount: number, pricePerGram: number) => number
  onExecuteSwap: (usdcAmount: number, pricePerGram: number, direction: 'buy' | 'sell') => Promise<SwapTransaction>
  onClearSwap: () => void
  onUpdateBalance: (usdc?: number, silver?: number) => void
  onRefreshBalances?: () => Promise<void>
}

export function SwapWidget({
  wallet,
  pricePerGram,
  isLoading,
  awaitingApproval = false,
  currentSwap,
  onCalculateSilver,
  onExecuteSwap,
  onClearSwap,
  onUpdateBalance,
  onRefreshBalances,
}: SwapWidgetProps) {
  const [usdcAmount, setUsdcAmount] = useState('')
  const [silverAmount, setSilverAmount] = useState('')
  const [direction, setDirection] = useState<'buy' | 'sell'>('buy')
  const [showSuccess, setShowSuccess] = useState(false)

  // Calculate output when input changes
  useEffect(() => {
    if (direction === 'buy') {
      const numUsdc = parseFloat(usdcAmount)
      if (!isNaN(numUsdc) && numUsdc > 0) {
        const silver = onCalculateSilver(numUsdc, pricePerGram)
        setSilverAmount(silver.toFixed(4))
      } else {
        setSilverAmount('')
      }
    } else {
      const numSilver = parseFloat(silverAmount)
      if (!isNaN(numSilver) && numSilver > 0) {
        const usdc = numSilver * pricePerGram
        setUsdcAmount(usdc.toFixed(2))
      } else {
        setUsdcAmount('')
      }
    }
  }, [usdcAmount, silverAmount, direction, pricePerGram, onCalculateSilver])

  // Handle swap completion
  useEffect(() => {
    if (currentSwap?.status === 'completed' && !showSuccess) {
      setShowSuccess(true)
      
      // Refresh balances from chain (this is the real balance)
      if (onRefreshBalances) {
        onRefreshBalances()
      } else {
        // Fallback to calculated update if refreshBalances not available
        if (direction === 'buy') {
          onUpdateBalance(
            wallet.balance.usdc - currentSwap.usdcAmount,
            wallet.balance.silver + currentSwap.silverAmount
          )
        } else {
          onUpdateBalance(
            wallet.balance.usdc + currentSwap.usdcAmount,
            wallet.balance.silver - currentSwap.silverAmount
          )
        }
      }
      
      // Clear after 3 seconds
      setTimeout(() => {
        setShowSuccess(false)
        onClearSwap()
        setUsdcAmount('')
        setSilverAmount('')
      }, 3000)
    }
  }, [currentSwap, showSuccess, direction, wallet.balance, onUpdateBalance, onClearSwap, onRefreshBalances])

  const handleSwap = async () => {
    if (!wallet.connected || wallet.chain !== 'arc') return

    if (direction === 'buy') {
      const numUsdc = parseFloat(usdcAmount)
      if (isNaN(numUsdc) || numUsdc <= 0) return

      try {
        const result = await onExecuteSwap(numUsdc, pricePerGram, 'buy')
        // Only refresh if swap completed successfully
        if (result.status === 'completed' && onRefreshBalances) {
          await onRefreshBalances()
        }
      } catch {
        // Swap failed - error handled in hook
      }
    } else {
      // Sell silver for USDC
      const numSilver = parseFloat(silverAmount)
      if (isNaN(numSilver) || numSilver <= 0) return

      // Calculate USDC amount from silver
      const numUsdc = numSilver * pricePerGram

      try {
        const result = await onExecuteSwap(numUsdc, pricePerGram, 'sell')
        // Only refresh if swap completed successfully
        if (result.status === 'completed' && onRefreshBalances) {
          await onRefreshBalances()
        }
      } catch {
        // Swap failed - error handled in hook
      }
    }
  }

  const toggleDirection = () => {
    setDirection(d => d === 'buy' ? 'sell' : 'buy')
    setUsdcAmount('')
    setSilverAmount('')
  }

  const setMaxAmount = () => {
    if (direction === 'buy') {
      setUsdcAmount(wallet.balance.usdc.toFixed(2))
    } else {
      setSilverAmount(wallet.balance.silver.toFixed(4))
    }
  }

  const canSwap = wallet.connected && 
    wallet.chain === 'arc' && 
    parseFloat(usdcAmount) > 0 &&
    (direction === 'buy' 
      ? parseFloat(usdcAmount) <= wallet.balance.usdc 
      : parseFloat(silverAmount) <= wallet.balance.silver)

  return (
    <Card id="swap" className="overflow-hidden bg-card shadow-soft-lg">
      <CardHeader className="border-b border-border/30 bg-gradient-to-r from-accent/5 via-transparent to-success/5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/20">
                <ArrowUpDown className="h-4 w-4 text-primary" />
              </div>
              Swap for Silver
            </CardTitle>
            <CardDescription className="mt-1">
              Exchange USDC for ASLV tokens on Arc
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-success/10 px-3 py-1.5">
            <Zap className="h-3.5 w-3.5 text-success" />
            <span className="text-xs font-medium text-success">
              Sub-second finality
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Awaiting Wallet Approval */}
        {awaitingApproval && (
          <div className="rounded-lg border border-orange-500/30 bg-orange-50 p-4 space-y-4">
            <div className="flex items-center gap-3">
              <Loader2 className="h-5 w-5 text-orange-600 animate-spin" />
              <div className="flex-1">
                <p className="font-medium text-orange-800">Confirm in MetaMask</p>
                <p className="text-sm text-orange-700 mt-1">
                  A signature request has been sent to your wallet
                </p>
              </div>
            </div>
            
            {/* Transaction Summary */}
            <div className="rounded-lg border border-orange-200 bg-white p-3 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">You Pay</span>
                <span className="font-mono font-medium">${usdcAmount} USDC</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">You Receive</span>
                <span className="font-mono font-medium text-green-600">{silverAmount}g ASLV</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Price</span>
                <span className="font-mono">${pricePerGram.toFixed(4)}/g</span>
              </div>
            </div>
            
            <p className="text-center font-mono text-xs text-orange-600">
              Please check your MetaMask wallet extension and sign the message
            </p>
          </div>
        )}

        {/* Success Message */}
        {showSuccess && currentSwap?.status === 'completed' && (
          <div className="rounded-lg border border-success/30 bg-success/5 p-4 space-y-2">
            <div className="flex items-center gap-2 text-success">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-medium">Swap Complete!</span>
            </div>
            <p className="text-sm text-muted-foreground">
              {direction === 'buy' 
                ? `Received ${currentSwap.silverAmount.toFixed(4)}g of silver`
                : `Received $${currentSwap.usdcAmount.toFixed(2)} USDC`
              }
            </p>
            <p className="text-xs text-muted-foreground font-mono">
              Finalized in {((currentSwap.completedAt! - currentSwap.timestamp) / 1000).toFixed(2)}s
            </p>
          </div>
        )}

        {/* Warning for wrong chain */}
        {wallet.connected && wallet.chain !== 'arc' && (
          <div className="rounded-lg border border-accent/30 bg-accent/5 p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-accent mt-0.5" />
              <div>
                <p className="font-medium text-accent">Switch to Arc Network</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Swap is only available on the Arc network. Bridge your USDC first, then connect your Arc wallet.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Swap Form */}
        <div className="space-y-4">
          {/* Input (Pay) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                {direction === 'buy' ? 'You Pay' : 'You Sell'}
              </span>
              {wallet.connected && wallet.chain === 'arc' && (
                <span className="text-xs text-muted-foreground">
                  Balance: {direction === 'buy' 
                    ? `$${wallet.balance.usdc.toFixed(2)}` 
                    : `${wallet.balance.silver.toFixed(4)}g`
                  }
                </span>
              )}
            </div>
            
            <div className="relative">
              <Input
                type="number"
                placeholder="0.00"
                value={direction === 'buy' ? usdcAmount : silverAmount}
                onChange={(e) => direction === 'buy' 
                  ? setUsdcAmount(e.target.value) 
                  : setSilverAmount(e.target.value)
                }
                className="h-14 border-border/50 bg-muted/30 pr-28 text-xl font-medium tabular-nums"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 px-2 text-xs"
                  onClick={setMaxAmount}
                  disabled={!wallet.connected || wallet.chain !== 'arc'}
                >
                  MAX
                </Button>
                <div className="flex items-center gap-1.5">
                  {direction === 'buy' ? (
                    <>
                      <div className="h-5 w-5 rounded-full bg-[#2775CA] flex items-center justify-center">
                        <span className="text-[10px] font-bold text-white">$</span>
                      </div>
                      <span className="text-sm font-medium">USDC</span>
                    </>
                  ) : (
                    <>
                      <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-primary">Ag</span>
                      </div>
                      <span className="text-sm font-medium">ASLV</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Swap Direction Button */}
          <div className="flex justify-center">
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-full border-border/50 bg-muted/30 hover:bg-muted"
              onClick={toggleDirection}
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>

          {/* Output (Receive) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                {direction === 'buy' ? 'You Receive' : 'You Get'}
              </span>
              {wallet.connected && wallet.chain === 'arc' && (
                <span className="text-xs text-muted-foreground">
                  Balance: {direction === 'buy' 
                    ? `${wallet.balance.silver.toFixed(4)}g` 
                    : `$${wallet.balance.usdc.toFixed(2)}`
                  }
                </span>
              )}
            </div>
            
            <div className="rounded-lg border border-border/50 bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xl font-medium tabular-nums">
                  {direction === 'buy' ? silverAmount || '0.0000' : usdcAmount || '0.00'}
                </span>
                <div className="flex items-center gap-1.5">
                  {direction === 'buy' ? (
                    <>
                      <div className="h-5 w-5 rounded-full bg-primary/20 flex items-center justify-center">
                        <span className="text-[10px] font-bold text-primary">Ag</span>
                      </div>
                      <span className="text-sm font-medium">ASLV</span>
                    </>
                  ) : (
                    <>
                      <div className="h-5 w-5 rounded-full bg-[#2775CA] flex items-center justify-center">
                        <span className="text-[10px] font-bold text-white">$</span>
                      </div>
                      <span className="text-sm font-medium">USDC</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Swap Details */}
        {(parseFloat(usdcAmount) > 0 || parseFloat(silverAmount) > 0) && (
          <div className="rounded-lg border border-border/30 bg-muted/20 p-3 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Price</span>
              <span className="font-mono">1g ASLV = ${pricePerGram.toFixed(4)} USDC</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Swap Fee</span>
              <span>0.3%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Gas</span>
              <span className="text-success">Paid in USDC (Native)</span>
            </div>
          </div>
        )}

        {/* Swap Button */}
        <Button
          className="w-full h-12 text-base font-medium"
          disabled={!canSwap || isLoading || awaitingApproval}
          onClick={handleSwap}
        >
          {awaitingApproval ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Confirm in Wallet...
            </>
          ) : isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Processing...
            </>
          ) : !wallet.connected ? (
            'Connect Wallet'
          ) : wallet.chain !== 'arc' ? (
            'Switch to Arc'
          ) : !usdcAmount || parseFloat(usdcAmount) <= 0 ? (
            'Enter Amount'
          ) : direction === 'buy' && parseFloat(usdcAmount) > wallet.balance.usdc ? (
            'Insufficient USDC'
          ) : direction === 'sell' && parseFloat(silverAmount) > wallet.balance.silver ? (
            'Insufficient ASLV'
          ) : (
            direction === 'buy' ? 'Buy Silver' : 'Sell Silver'
          )}
        </Button>

        {/* Arc Network Badge */}
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <div className="h-4 w-4 rounded-full bg-accent/20 flex items-center justify-center">
            <span className="text-[8px] font-bold text-accent">A</span>
          </div>
          <span>Powered by Arc Network • Native USDC Gas</span>
        </div>
      </CardContent>
    </Card>
  )
}
