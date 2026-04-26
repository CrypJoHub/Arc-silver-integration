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
  const silverPrice = useSilverPrice(3000)
  const bridge = useBridge()
  const swap = useSwap()
  const vaultStats = useVaultStats()

  // Determine if on correct network (Arc Testnet)
  const isCorrectNetwork = !wallet.wallet.connected || 
    wallet.wallet.chain === 'solana' || 
    (typeof window !== 'undefined' && 
     (window as { ethereum?: { chainId?: string } }).ethereum?.chainId === ARC_TESTNET.chainIdHex)

  return (
    <div className="min-h-screen gradient-bg">
      {/* Subtle gradient background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-teal-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-slate-400/5 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        <Header 
          wallet={wallet.wallet}
          isConnecting={wallet.isConnecting}
          onConnectSolana={wallet.connectSolana}
          onConnectArc={wallet.connectArc}
          onDisconnect={wallet.disconnect}
          onSwitchNetwork={wallet.switchToArcNetwork}
          isCorrectNetwork={isCorrectNetwork}
        />

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Hero Section */}
          <section className="mb-16 text-center">
            <div className="mx-auto max-w-3xl space-y-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-800/80 backdrop-blur-sm border border-slate-700/50 shadow-lg px-5 py-2">
                <Shield className="h-4 w-4 text-indigo-400" />
                <span className="font-mono text-xs uppercase tracking-wider text-slate-300">Architects Program</span>
                <span className="font-mono text-xs uppercase tracking-wider text-teal-400 font-medium">Silver-Standard</span>
              </div>
              
              <h1 className="font-mono text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl text-balance">
                Bridge Silver to the{' '}
                <span className="bg-gradient-to-r from-indigo-400 to-teal-400 bg-clip-text text-transparent">
                  Future of Finance
                </span>
              </h1>
              
              <p className="mx-auto max-w-2xl text-lg text-slate-300 text-pretty">
                Cross-chain silver-backed tokens powered by Circle CCTP. Bridge USDC from Solana to Arc 
                and swap for ASLV tokens - each representing 1 gram of physical silver.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
                <Button 
                  size="lg" 
                  className="gap-2 rounded-full px-8 py-6 text-base font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg transition-all" 
                  onClick={() => document.getElementById('bridge')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Start Bridging
                  <ArrowRight className="h-5 w-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="gap-2 rounded-full px-8 py-6 text-base font-semibold border-slate-600 text-slate-200 hover:bg-slate-800 hover:border-slate-500 shadow-lg transition-all" 
                  onClick={() => document.getElementById('proof')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  View Proof of Reserve
                  <ExternalLink className="h-5 w-5" />
                </Button>
              </div>

              {/* Key Stats */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-6">
                <div className="flex items-center gap-2 rounded-full bg-slate-800/60 backdrop-blur-sm border border-slate-700/50 px-4 py-2">
                  <Zap className="h-4 w-4 text-emerald-400" />
                  <span className="font-mono text-sm text-slate-300">Sub-second finality</span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-slate-800/60 backdrop-blur-sm border border-slate-700/50 px-4 py-2">
                  <Shield className="h-4 w-4 text-indigo-400" />
                  <span className="font-mono text-sm text-slate-300">100% backed</span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-slate-800/60 backdrop-blur-sm border border-slate-700/50 px-4 py-2">
                  <Coins className="h-4 w-4 text-teal-400" />
                  <span className="font-mono text-sm text-slate-300">Native USDC gas</span>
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
          <footer className="border-t border-slate-700/50 pt-8 pb-12 bg-slate-900/60 backdrop-blur-sm rounded-t-2xl mt-8">
            <div className="flex flex-col items-center justify-between gap-6 sm:flex-row px-6">
              <div className="flex items-center gap-3">
                <div className="relative flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 border border-slate-700/50">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-7 w-7 text-indigo-400"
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
                  <p className="font-mono font-semibold text-white">Arc Silver</p>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-slate-400">Architects Program</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-6">
                <a href="https://docs.arc.network" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-slate-400 hover:text-indigo-400 transition-colors">Docs</a>
                <a href="https://github.com/circlefin/arc-node" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-slate-400 hover:text-indigo-400 transition-colors">GitHub</a>
                <a href="https://docs.arc.network/arc/references/contract-addresses" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-slate-400 hover:text-indigo-400 transition-colors">Contracts</a>
                <a href="https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/ChainSecurity_Circle_CCTP_V2_audit%20(1).pdf" target="_blank" rel="noopener noreferrer" className="font-mono text-xs uppercase tracking-wide text-slate-400 hover:text-indigo-400 transition-colors">Audit</a>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 rounded-full bg-slate-800 border border-slate-700/50 px-4 py-2">
                  <div className="h-4 w-4 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                  <span className="text-xs text-slate-300">Solana</span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-slate-800 border border-slate-700/50 px-4 py-2">
                  <div className="h-4 w-4 rounded-full bg-gradient-to-br from-indigo-500 to-teal-400" />
                  <span className="text-xs text-slate-300">Arc</span>
                </div>
              </div>
            </div>

            <div className="mt-8 text-center font-mono text-[10px] uppercase tracking-widest text-slate-500">
              <p>Powered by Circle CCTP / Arc Network</p>
              <p className="mt-1">Architects Program Level 5 Submission</p>
            </div>
          </footer>
        </main>
      </div>
    </div>
  )
}
