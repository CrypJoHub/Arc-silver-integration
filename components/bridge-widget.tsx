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
  ArrowRight,
  AlertCircle,
  Wallet
} from 'lucide-react'
import type { WalletState, BridgeTransaction, BridgeQuote } from '@/lib/types'
import type { DualWalletState } from '@/hooks/use-wallet'

interface BridgeWidgetProps {
  wallet: WalletState
  dualWallet: DualWalletState
  isLoading: boolean
  pendingApproval?: boolean
  currentTransaction: BridgeTransaction | null
  onGetQuote: (amount: number) => Promise<BridgeQuote>
  onInitiateBridge: (amount: number, sourceAddress: string, destinationAddress: string) => Promise<BridgeTransaction>
  onClearTransaction: () => void
  onConnectSolana?: () => void
  onConnectArc?: () => void
  isConnecting?: boolean
  onRefreshBalances?: () => Promise<void>
  onAddBridgedUsdc?: (amount: number) => void
}

export function BridgeWidget({
  wallet,
  dualWallet,
  isLoading,
  pendingApproval = false,
  currentTransaction,
  onGetQuote,
  onInitiateBridge,
  onClearTransaction,
  onConnectSolana,
  onConnectArc,
  isConnecting = false,
  onRefreshBalances,
  onAddBridgedUsdc,
}: BridgeWidgetProps) {
  const [amount, setAmount] = useState('')
  const [quote, setQuote] = useState<BridgeQuote | null>(null)
  const [isQuoting, setIsQuoting] = useState(false)
  const [destinationAddress, setDestinationAddress] = useState('')
  
  // Use the pendingApproval prop from the hook instead of local state
  const awaitingApproval = pendingApproval
  
  // SOL balance for bridging
  const solBalance = dualWallet.solana.balance.sol

  // Check if both wallets are connected
  const solanaConnected = dualWallet.solana.connected
  const arcConnected = dualWallet.arc.connected
  const bothWalletsConnected = solanaConnected && arcConnected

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
    if (!bothWalletsConnected || !quote) return

    const sourceAddress = dualWallet.solana.address!
    const targetAddress = destinationAddress || dualWallet.arc.address!
    const bridgedUsdcAmount = quote.outputAmount
    
    try {
      // The pendingApproval state is managed by the useBridge hook
      await onInitiateBridge(quote.inputAmount, sourceAddress, targetAddress)
      
      // Add bridged USDC to Arc balance (simulated mint on Arc)
      if (onAddBridgedUsdc) {
        onAddBridgedUsdc(bridgedUsdcAmount)
      }
      
      // Refresh Solana balance after SOL was sent
      if (onRefreshBalances) {
        await onRefreshBalances()
      }
      
      // Clear the amount input after successful bridge
      setAmount('')
      setQuote(null)
    } catch (error) {
      console.error('Bridge failed:', error)
    }
  }

  const setMaxAmount = () => {
    // Leave a small amount for transaction fees
    const maxBal = Math.max(0, solBalance - 0.01)
    setAmount(maxBal.toFixed(4))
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

  // Truncate address
  const truncateAddress = (addr: string | null) => {
    if (!addr) return ''
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  return (
    <Card id="bridge" className="overflow-hidden bg-card shadow-soft-lg">
      <CardHeader className="border-b border-border/30 bg-gradient-to-r from-[#9945FF]/5 via-transparent to-accent/5">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#9945FF] to-[#14F195]">
                <ArrowRight className="h-4 w-4 text-white" />
              </div>
              <span className="font-mono text-lg font-semibold">Bridge from Solana</span>
            </CardTitle>
            <CardDescription className="mt-1 font-mono text-[10px] uppercase tracking-widest">
              Bridge Devnet SOL to Arc USDC
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-muted/50 px-3 py-1.5">
            <Zap className="h-3.5 w-3.5 text-accent" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              ~60s transfer
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {/* Devnet Notice */}
        <div className="rounded-lg border border-blue-500/30 bg-blue-50 p-3">
          <div className="flex items-start gap-2">
            <Shield className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-mono text-xs font-medium text-blue-800">Devnet Demo</p>
              <p className="font-mono text-[10px] text-blue-700 mt-0.5">
                This bridge uses Solana Devnet. SOL is sent to the Arc Bridge Treasury (Devnet Faucet address) and USDC is minted on Arc Testnet. Only use testnet/devnet funds.
              </p>
            </div>
          </div>
        </div>
        
        {/* Connection Required Alert */}
        {!bothWalletsConnected && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-50 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-mono text-sm font-medium text-amber-800">Connect Both Wallets</p>
                <p className="font-mono text-xs text-amber-700 mt-1">
                  To bridge SOL from Solana Devnet to USDC on Arc, you need to connect both Phantom (Solana) and MetaMask (Arc) wallets simultaneously.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Wallet Connection Status */}
        <div className="rounded-lg border border-border/30 bg-muted/20 p-4 space-y-3">
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Wallet Status {bothWalletsConnected && <span className="text-success ml-2">Ready to Bridge</span>}
          </p>
          <div className="grid grid-cols-2 gap-3">
            {/* Solana Wallet */}
            <div className={`rounded-lg border p-3 ${solanaConnected ? 'border-success/30 bg-success/5' : 'border-border/50 bg-muted/30'}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                  <span className="font-mono text-xs font-medium">Solana</span>
                </div>
                {solanaConnected ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              {solanaConnected ? (
                <div className="space-y-1">
                  <p className="font-mono text-[10px] text-muted-foreground truncate">
                    {truncateAddress(dualWallet.solana.address)}
                  </p>
                  <p className="font-mono text-xs font-medium">
                    {dualWallet.solana.balance.sol.toFixed(4)} SOL
                  </p>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    ${dualWallet.solana.balance.usdc.toFixed(2)} USDC
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Not connected
                  </p>
                  {onConnectSolana && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={onConnectSolana}
                      disabled={isConnecting}
                      className="w-full h-7 font-mono text-[10px] uppercase tracking-wide"
                    >
                      {isConnecting ? 'Connecting...' : 'Connect Phantom'}
                    </Button>
                  )}
                </div>
              )}
            </div>

            {/* Arc Wallet */}
            <div className={`rounded-lg border p-3 ${arcConnected ? 'border-success/30 bg-success/5' : 'border-border/50 bg-muted/30'}`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-accent" />
                  <span className="font-mono text-xs font-medium">Arc</span>
                </div>
                {arcConnected ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                )}
              </div>
              {arcConnected ? (
                <div className="space-y-1">
                  <p className="font-mono text-[10px] text-muted-foreground truncate">
                    {truncateAddress(dualWallet.arc.address)}
                  </p>
                  <p className="font-mono text-xs font-medium">
                    ${dualWallet.arc.balance.usdc.toFixed(2)} USDC
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Not connected
                  </p>
                  {onConnectArc && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={onConnectArc}
                      disabled={isConnecting}
                      className="w-full h-7 font-mono text-[10px] uppercase tracking-wide"
                    >
                      {isConnecting ? 'Connecting...' : 'Connect MetaMask'}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Awaiting Wallet Approval */}
        {awaitingApproval && (
          <div className="rounded-lg border border-purple-500/30 bg-purple-50 p-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <Loader2 className="h-6 w-6 text-purple-600 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Wallet className="h-3 w-3 text-purple-600" />
                </div>
              </div>
              <div className="flex-1">
                <p className="font-mono text-sm font-medium text-purple-800">Confirm in Phantom Wallet</p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-purple-700">
                  A signature request has been sent to your wallet
                </p>
              </div>
            </div>
            
            {/* Transaction Summary */}
            <div className="rounded-lg border border-purple-200 bg-white p-3 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Amount</span>
                <span className="font-mono font-medium">{amount} SOL</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">You will receive</span>
                <span className="font-mono font-medium text-green-600">${quote?.outputAmount.toFixed(2)} USDC</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Network</span>
                <span className="font-mono">Solana Devnet → Arc Testnet</span>
              </div>
            </div>
            
            <p className="text-center font-mono text-xs text-purple-600">
              Please check your Phantom wallet extension and approve the transaction
            </p>
          </div>
        )}

        {/* Active Transaction */}
        {currentTransaction && currentTransaction.status !== 'completed' && !awaitingApproval && (
          <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-medium uppercase tracking-wide">Bridge in Progress</span>
              <div className={`flex items-center gap-2 ${getStatusColor(currentTransaction.status)}`}>
                {getStatusIcon(currentTransaction.status)}
                <span className="font-mono text-xs capitalize">{currentTransaction.status}</span>
              </div>
            </div>
            
            <div className="space-y-2">
              <div className="flex justify-between font-mono text-xs">
                <span className="text-muted-foreground">Amount</span>
                <span className="tabular-nums">${currentTransaction.amount.toFixed(2)} USDC</span>
              </div>
              
              {/* Progress Steps */}
              <div className="flex items-center gap-2 pt-2">
                <div className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-medium ${
                  currentTransaction.txHashSource 
                    ? 'bg-success text-success-foreground' 
                    : 'bg-primary text-primary-foreground animate-pulse'
                }`}>
                  1
                </div>
                <div className={`h-0.5 flex-1 ${
                  currentTransaction.txHashSource ? 'bg-success' : 'bg-muted'
                }`} />
                <div className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-medium ${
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
                <div className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-medium ${
                  currentTransaction.status === 'completed' 
                    ? 'bg-success text-success-foreground' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  3
                </div>
              </div>
              <div className="flex justify-between font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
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
                <span className="font-mono text-sm font-medium">Bridge Complete!</span>
              </div>
              <span className="font-mono text-[10px] text-muted-foreground">
                {((currentTransaction.completedAt! - currentTransaction.timestamp) / 1000).toFixed(1)}s
              </span>
            </div>
            <p className="font-mono text-xs text-muted-foreground">
              ${currentTransaction.amount.toFixed(2)} USDC has been bridged to Arc
            </p>
            <Button variant="outline" size="sm" onClick={onClearTransaction} className="font-mono text-xs uppercase tracking-wide">
              New Bridge
            </Button>
          </div>
        )}

        {/* Bridge Form */}
        {(!currentTransaction || currentTransaction.status === 'completed' || currentTransaction.status === 'failed') && !awaitingApproval && (
          <>
            {/* From Section - SOL on Solana Devnet */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">From</span>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                  <span className="font-mono text-xs font-medium">Solana Devnet</span>
                </div>
              </div>
              
              <div className="relative">
                <Input
                  type="number"
                  placeholder="0.0000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-14 border-border/30 bg-muted/30 pr-24 font-mono text-xl font-medium tabular-nums"
                  disabled={!bothWalletsConnected}
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 px-2 font-mono text-[10px] uppercase tracking-wide"
                    onClick={setMaxAmount}
                    disabled={!solanaConnected}
                  >
                    MAX
                  </Button>
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-gradient-to-br from-[#9945FF]/10 to-[#14F195]/10 border border-[#9945FF]/20">
                    <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                    <span className="font-mono text-xs font-medium">SOL</span>
                  </div>
                </div>
              </div>
              
              {solanaConnected && (
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Balance: {solBalance.toFixed(4)} SOL
                </p>
              )}
            </div>

            {/* Arrow */}
            <div className="flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border/30 bg-muted/30">
                <ArrowDown className="h-5 w-5 text-muted-foreground" />
              </div>
            </div>

            {/* To Section - USDC on Arc */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-medium uppercase tracking-widest text-muted-foreground">To</span>
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 rounded-full bg-gray-900" />
                  <span className="font-mono text-xs font-medium">Arc Testnet</span>
                </div>
              </div>
              
              <div className="rounded-lg border border-border/30 bg-muted/30 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xl font-medium tabular-nums">
                    {isQuoting ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : quote ? (
                      `$${quote.outputAmount.toFixed(2)}`
                    ) : (
                      '$0.00'
                    )}
                  </span>
                  <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#2775CA]/10 border border-[#2775CA]/20">
                    <div className="h-4 w-4 rounded-full bg-[#2775CA]" />
                    <span className="font-mono text-xs font-medium">USDC</span>
                  </div>
                </div>
              </div>

              {/* Destination Address */}
              <Input
                placeholder={arcConnected ? `Default: ${truncateAddress(dualWallet.arc.address)}` : "Connect Arc wallet first"}
                value={destinationAddress}
                onChange={(e) => setDestinationAddress(e.target.value)}
                className="border-border/30 bg-muted/30 font-mono text-xs"
                disabled={!arcConnected}
              />
            </div>

            {/* Quote Details */}
            {quote && bothWalletsConnected && (
              <div className="rounded-lg border border-border/30 bg-muted/20 p-3 space-y-2">
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Bridge Fee</span>
                  <span className="tabular-nums">${quote.fee.toFixed(4)} (0.1%)</span>
                </div>
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Estimated Time</span>
                  <span>~{quote.estimatedTime}s</span>
                </div>
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-muted-foreground">Route</span>
                  <span className="text-[10px]">{quote.route.join(' → ')}</span>
                </div>
              </div>
            )}

            {/* Bridge Button */}
            <Button
              className="w-full h-12 font-mono text-sm font-medium uppercase tracking-wide"
              disabled={!bothWalletsConnected || !quote || isLoading || parseFloat(amount) > solBalance}
              onClick={handleBridge}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Bridging...
                </>
              ) : !solanaConnected && !arcConnected ? (
                'Connect Both Wallets'
              ) : !solanaConnected ? (
                'Connect Solana Wallet'
              ) : !arcConnected ? (
                'Connect Arc Wallet'
              ) : !amount || parseFloat(amount) <= 0 ? (
                'Enter Amount'
              ) : parseFloat(amount) > solBalance ? (
                'Insufficient SOL Balance'
              ) : (
                'Bridge SOL to USDC'
              )}
            </Button>

            {/* Security Badge */}
            <div className="flex items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              <span>Secured by Circle CCTP</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
