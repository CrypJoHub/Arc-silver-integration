'use client'

import { useEffect } from 'react'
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
import { usePrivy, useWallets } from '@privy-io/react-auth'
import { 
  ArrowRight, 
  Shield, 
  Zap, 
  Coins,
  ExternalLink
} from 'lucide-react'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { ARC_TESTNET } from '@/lib/contracts'

export default function ArcSilverApp() {
  const wallet = useWallet()
  const silverPrice = useSilverPrice(2000)
  const bridge = useBridge()
  const swap = useSwap()
  const vaultStats = useVaultStats()
  
  // Privy wallet integration
  const { authenticated: privyAuthenticated } = usePrivy()
  const { wallets: privyWallets } = useWallets()
  
  // Set Privy wallet provider for swap transactions when Privy wallet is connected
  useEffect(() => {
    const setupPrivyProvider = async () => {
      if (privyAuthenticated && wallet.wallet.connected) {
        // First, always set the wallet address for API-only mode
        swap.setWalletAddress(wallet.wallet.address)
        
        // Then try to get embedded wallet provider if available
        if (privyWallets.length > 0) {
          const privyWallet = privyWallets[0]
          try {
            // Get the Ethereum provider from Privy wallet
            const provider = await privyWallet.getEthereumProvider()
            if (provider) {
              swap.setExternalProvider(provider, privyWallet.address)
            }
          } catch (err) {
            console.error('Failed to get Privy wallet provider, using API-only mode:', err)
            // API-only mode will be used via setWalletAddress
          }
        }
      } else if (!privyAuthenticated) {
        // Clear provider and wallet address when Privy is not connected
        swap.setExternalProvider(null)
        swap.setWalletAddress(null)
      }
    }
    
    setupPrivyProvider()
  }, [privyAuthenticated, privyWallets, wallet.wallet.connected, wallet.wallet.address, swap])

  // Determine if on correct network (Arc Testnet) - use the hook's tracked state
  const isCorrectNetwork = !wallet.wallet.connected || 
    wallet.wallet.chain === 'solana' || 
    wallet.dualWallet.arc.isCorrectNetwork ||
    wallet.isCorrectNetwork

  return (
    <div className="min-h-screen min-h-dvh bg-gray-50 no-pull-refresh">
      {/* Clean minimal background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 right-0 w-[300px] sm:w-[450px] lg:w-[600px] h-[300px] sm:h-[450px] lg:h-[600px] bg-lime-100/40 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[250px] sm:w-[375px] lg:w-[500px] h-[250px] sm:h-[375px] lg:h-[500px] bg-gray-100 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        <Header
          wallet={wallet.wallet}
          dualWallet={wallet.dualWallet}
          isConnecting={wallet.isConnecting}
          onConnectSolana={wallet.connectSolana}
          onConnectArc={wallet.connectArc}
          onConnectPrivyWallet={wallet.connectPrivyWallet}
          onDisconnect={wallet.disconnect}
          onSwitchChain={wallet.switchChain}
          onSwitchNetwork={wallet.switchToArcNetwork}
          isCorrectNetwork={isCorrectNetwork}
        />

        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          {/* Hero Section */}
          <section className="mb-8 sm:mb-12 lg:mb-16 text-center">
            <div className="mx-auto max-w-3xl space-y-4 sm:space-y-6 lg:space-y-8">
              <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-white border border-gray-200 shadow-sm px-3 sm:px-5 py-2">
                <Shield className="h-4 w-4 text-gray-900 flex-shrink-0" />
                <span className="font-mono text-[10px] sm:text-xs uppercase tracking-wider text-gray-500">Architects Program</span>
                <span className="font-mono text-[10px] sm:text-xs uppercase tracking-wider text-lime-600 font-medium">Silver-Standard</span>
              </div>
              
              <h1 className="font-sans text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-gray-900 text-balance px-2">
                Bridge Silver to the{' '}
                <span className="text-gray-900">
                  Future of Finance
                </span>
              </h1>
              
              <p className="mx-auto max-w-2xl text-base sm:text-lg text-gray-600 text-pretty px-4 sm:px-0">
                Cross-chain silver-backed tokens powered by Circle CCTP. Bridge USDC from Solana to Arc 
                and swap for ASLV tokens - each representing 1 gram of physical silver.
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2 sm:pt-4 px-4 sm:px-0">
                <Button 
                  size="lg" 
                  className="w-full sm:w-auto gap-2 rounded-full px-6 sm:px-8 py-5 sm:py-6 text-sm sm:text-base font-semibold bg-gray-900 hover:bg-gray-800 text-white shadow-lg transition-all" 
                  onClick={() => document.getElementById('bridge')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Start Bridging
                  <ArrowRight className="h-4 sm:h-5 w-4 sm:w-5" />
                </Button>
                <Button 
                  size="lg" 
                  variant="outline"
                  className="w-full sm:w-auto gap-2 rounded-full px-6 sm:px-8 py-5 sm:py-6 text-sm sm:text-base font-semibold border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400 shadow-sm transition-all" 
                  onClick={() => document.getElementById('proof')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  View Proof of Reserve
                  <ExternalLink className="h-4 sm:h-5 w-4 sm:w-5" />
                </Button>
              </div>

              {/* Key Stats */}
              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 pt-4 sm:pt-6 px-2">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-white border border-gray-200 px-3 sm:px-4 py-1.5 sm:py-2">
                  <Zap className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-lime-600 flex-shrink-0" />
                  <span className="font-mono text-xs sm:text-sm text-gray-700 whitespace-nowrap">Sub-second finality</span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-white border border-gray-200 px-3 sm:px-4 py-1.5 sm:py-2">
                  <Shield className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-gray-900 flex-shrink-0" />
                  <span className="font-mono text-xs sm:text-sm text-gray-700 whitespace-nowrap">100% backed</span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-white border border-gray-200 px-3 sm:px-4 py-1.5 sm:py-2">
                  <Coins className="h-3.5 sm:h-4 w-3.5 sm:w-4 text-gray-700 flex-shrink-0" />
                  <span className="font-mono text-xs sm:text-sm text-gray-700 whitespace-nowrap">Native USDC gas</span>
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
          <section className="mb-6 sm:mb-8" id="bridge">
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
              {/* Bridge Widget */}
              <div className="md:col-span-1">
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
                  isConnecting={wallet.isConnecting}
                  onRefreshBalances={wallet.refreshBalances}
                />
              </div>

              {/* Swap Widget */}
              <div className="md:col-span-1" id="swap">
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
                  onRefreshBalances={wallet.refreshBalances}
                />
              </div>

              {/* Transaction Feed */}
              <div className="md:col-span-2 lg:col-span-1">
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
          <footer className="border-t border-gray-200 pt-6 sm:pt-8 pb-8 sm:pb-12 bg-white rounded-t-2xl mt-6 sm:mt-8 safe-area-bottom" suppressHydrationWarning>
            <div className="flex flex-col items-center justify-between gap-4 sm:gap-6 lg:flex-row px-4 sm:px-6" suppressHydrationWarning>
              <div className="flex items-center gap-2">
                <Image
                  src="/images/arc-logo.jpeg"
                  alt="Arc"
                  width={100}
                  height={36}
                  className="h-7 sm:h-9 w-auto object-contain"
                />
                <span className="font-mono text-[10px] uppercase tracking-widest text-gray-500">
                  Silver
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                <a href="https://docs.arc.network" target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] sm:text-xs uppercase tracking-wide text-gray-500 hover:text-gray-900 transition-colors">Docs</a>
                <a href="https://github.com/circlefin/arc-node" target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] sm:text-xs uppercase tracking-wide text-gray-500 hover:text-gray-900 transition-colors">GitHub</a>
                <a href="https://docs.arc.network/arc/references/contract-addresses" target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] sm:text-xs uppercase tracking-wide text-gray-500 hover:text-gray-900 transition-colors">Contracts</a>
                <a href="https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/ChainSecurity_Circle_CCTP_V2_audit%20(1).pdf" target="_blank" rel="noopener noreferrer" className="font-mono text-[10px] sm:text-xs uppercase tracking-wide text-gray-500 hover:text-gray-900 transition-colors">Audit</a>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-gray-100 border border-gray-200 px-3 sm:px-4 py-1.5 sm:py-2">
                  <div className="h-3 sm:h-4 w-3 sm:w-4 rounded-full bg-gradient-to-br from-[#9945FF] to-[#14F195]" />
                  <span className="text-[10px] sm:text-xs text-gray-700">Solana</span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 rounded-full bg-gray-100 border border-gray-200 px-3 sm:px-4 py-1.5 sm:py-2">
                  <div className="h-3 sm:h-4 w-3 sm:w-4 rounded-full bg-gray-900" />
                  <span className="text-[10px] sm:text-xs text-gray-700">Arc</span>
                </div>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 text-center font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-gray-400 px-4">
              <p>Powered by Circle CCTP / Arc Network</p>
              <p className="mt-1">Architects Program Level 5 Submission</p>
            </div>
            
            {/* X (Twitter) Button */}
            <div className="mt-4 flex justify-center" suppressHydrationWarning>
              <a 
                href="https://x.com/gregory_festus" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center h-6 w-6 rounded-full bg-gray-900 hover:bg-gray-700 transition-colors"
                aria-label="Follow on X"
                suppressHydrationWarning
              >
                <svg className="h-3 w-3 text-white" viewBox="0 0 24 24" fill="currentColor" suppressHydrationWarning>
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </footer>
        </main>
      </div>
    </div>
  )
}
