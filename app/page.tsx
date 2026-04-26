'use client'

import { Header } from '@/components/header'
import { PriceTicker } from '@/components/price-ticker'
import { BridgeWidget } from '@/components/bridge-widget'
import { SwapWidget } from '@/components/swap-widget'
import { VaultStats } from '@/components/vault-stats'
import { ProofOfReserve } from '@/components/proof-of-reserve'
import { LiveChart } from '@/components/live-chart'
import { TransactionFeed } from '@/components/transaction-feed'
import { NetworkStatus } from '@/components/network-status'
import { useWallet } from '@/hooks/use-wallet'
import { useSilverPrice } from '@/hooks/use-silver-price'
import { useBridge } from '@/hooks/use-bridge'
import { useSwap } from '@/hooks/use-swap'
import { useVaultStats } from '@/hooks/use-vault-stats'
import { 
  ArrowRight, 
  Shield, 
  Zap, 
  Coins,
  ExternalLink
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ARC_TESTNET } from '@/lib/contracts'

export default function ArcSilverApp() {
  const wallet = useWallet()
  const silverPrice = useSilverPrice(1000)
  const bridge = useBridge()
  const swap = useSwap()
  const vaultStats = useVaultStats()

  // Determine if on correct network (Arc Testnet)
  const isCorrectNetwork = !wallet.wallet.connected || 
    wallet.wallet.chain === 'solana' || 
    (typeof window !== 'undefined' && 
     (window as { ethereum?: { chainId?: string } }).ethereum?.chainId === ARC_TESTNET.chainIdHex)

  return (
    <div className="min-h-screen bg-background">
      <Header 
        wallet={wallet.wallet}
        isConnecting={wallet.isConnecting}
        onConnectSolana={wallet.connectSolana}
        onConnectArc={wallet.connectArc}
        onConnectEmail={() => wallet.connectWithEmail('user@example.com')}
        onDisconnect={wallet.disconnect}
        onSwitchNetwork={wallet.switchToArcNetwork}
        isCorrectNetwork={isCorrectNetwork}
      />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <section className="mb-12 text-center">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/5 px-4 py-1.5 shadow-soft-sm">
              <Shield className="h-4 w-4 text-accent" />
              <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Architects Program</span>
              <span className="font-mono text-xs uppercase tracking-wider text-accent font-medium">Silver-Standard</span>
            </div>
            
            <h1 className="font-mono text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl text-balance">
              Bridge Silver to the{' '}
              <span className="bg-gradient-to-r from-accent via-primary to-success bg-clip-text text-transparent">
                Future of Finance
              </span>
            </h1>
            
            <p className="mx-auto max-w-2xl text-muted-foreground text-pretty">
              Cross-chain silver-backed tokens powered by Circle CCTP. Bridge USDC from Solana to Arc 
              and swap for ASLV tokens - each representing 1 gram of physical silver.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button size="lg" className="gap-2 shadow-soft-md" onClick={() => document.getElementById('bridge')?.scrollIntoView({ behavior: 'smooth' })}>
                Start Bridging
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button size="lg" variant="outline" className="gap-2 shadow-soft-sm" onClick={() => document.getElementById('proof')?.scrollIntoView({ behavior: 'smooth' })}>
                View Proof of Reserve
                <ExternalLink className="h-4 w-4" />
              </Button>
            </div>

            {/* Key Stats */}
            <div className="flex flex-wrap items-center justify-center gap-6 pt-4">
              <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-soft-sm">
                <Zap className="h-4 w-4 text-success" />
                <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Sub-second finality</span>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-soft-sm">
                <Shield className="h-4 w-4 text-accent" />
                <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">100% backed</span>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-card px-4 py-2 shadow-soft-sm">
                <Coins className="h-4 w-4 text-primary" />
                <span className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Native USDC gas</span>
              </div>
            </div>
          </div>
        </section>

        {/* Price Ticker */}
        <section className="mb-8">
          <PriceTicker 
            price={silverPrice.price}
            pricePerGram={silverPrice.pricePerGram}
            isLive={silverPrice.isLive}
            onToggleLive={silverPrice.toggleLive}
          />
        </section>

        {/* Live Chart */}
        <section className="mb-8">
          <LiveChart 
            priceHistory={silverPrice.priceHistory}
            currentPrice={silverPrice.price.priceUsd}
            isLive={silverPrice.isLive}
          />
        </section>

        {/* Main Grid: Bridge + Swap + Feed */}
        <section className="mb-8" id="bridge">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Bridge Widget */}
            <div className="lg:col-span-1">
              <BridgeWidget 
                wallet={wallet.wallet}
                dualWallet={wallet.dualWallet}
                isLoading={bridge.isLoading}
                pendingApproval={bridge.pendingApproval}
                currentTransaction={bridge.currentTransaction}
                onGetQuote={bridge.getQuote}
                onInitiateBridge={bridge.initiateBridge}
                onClearTransaction={bridge.clearCurrentTransaction}
                onConnectSolana={wallet.connectSolana}
                onConnectArc={wallet.connectArc}
              />
            </div>

            {/* Swap Widget */}
            <div className="lg:col-span-1" id="swap">
              <SwapWidget 
                wallet={wallet.wallet}
                pricePerGram={silverPrice.pricePerGram}
                isLoading={swap.isLoading}
                awaitingApproval={swap.awaitingApproval}
                currentSwap={swap.currentSwap}
                onCalculateSilver={swap.calculateSilverAmount}
                onExecuteSwap={swap.executeSwap}
                onClearSwap={swap.clearCurrentSwap}
                onUpdateBalance={wallet.updateBalance}
              />
            </div>

            {/* Transaction Feed */}
            <div className="lg:col-span-1">
              <TransactionFeed />
            </div>
          </div>
        </section>

        {/* Network Status */}
        <section className="mb-8">
          <NetworkStatus chain={wallet.wallet.chain} />
        </section>

        {/* Vault Stats */}
        <section className="mb-8" id="vault">
          <VaultStats 
            stats={vaultStats.stats}
            pricePerGram={silverPrice.pricePerGram}
            isLoading={vaultStats.isLoading}
            onRefresh={vaultStats.refresh}
          />
        </section>

        {/* Proof of Reserve */}
        <section className="mb-8" id="proof">
          <ProofOfReserve 
            proofOfReserve={vaultStats.proofOfReserve}
            stats={vaultStats.stats}
          />
        </section>

        {/* Footer */}
        <footer className="border-t border-border/50 pt-8 pb-12">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-3">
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
              <div>
                <p className="font-mono font-semibold text-foreground">Arc Silver</p>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Architects Program</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6">
              <a href="https://docs.arc.network" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors">Docs</a>
              <a href="https://github.com/circlefin/arc-node" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors">GitHub</a>
              <a href="https://docs.arc.network/arc/references/contract-addresses" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors">Contracts</a>
              <a href="https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/ChainSecurity_Circle_CCTP_V2_audit%20(1).pdf" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors">Audit</a>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 rounded-full bg-card px-3 py-1.5 shadow-soft-sm">
                <div className="h-5 w-5 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                <span className="text-xs">Solana</span>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-card px-3 py-1.5 shadow-soft-sm">
                <div className="h-5 w-5 rounded-full bg-accent" />
                <span className="text-xs">Arc</span>
              </div>
            </div>
          </div>

          <div className="mt-8 text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            <p>Powered by Circle CCTP / Arc Network</p>
            <p className="mt-1">Architects Program Level 5 Submission</p>
          </div>
        </footer>
      </main>
    </div>
  )
}
