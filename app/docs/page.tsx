'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  ArrowLeft, 
  Shield, 
  Zap, 
  Coins,
  Globe,
  Lock,
  RefreshCw,
  CheckCircle2,
  ExternalLink,
  Wallet,
  ArrowRightLeft,
  Building2
} from 'lucide-react'

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white/95 backdrop-blur sticky top-0 z-50">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <Image
              src="/images/arc-logo.jpeg"
              alt="Arc Silver"
              width={28}
              height={28}
              className="rounded-full"
            />
            <span className="font-semibold text-gray-900">Documentation</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-12">
        {/* Hero Section */}
        <section className="text-center space-y-4 py-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-lime-100 px-4 py-1.5 text-sm font-medium text-lime-800">
            <Coins className="h-4 w-4" />
            Silver-Backed Digital Assets
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 tracking-tight">
            Arc Silver
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto">
            Bridge USDC from Solana to Arc Network and swap for ASLV silver-backed tokens. 
            Real silver. Real ownership. Blockchain verified.
          </p>
        </section>

        {/* Mission Section */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <Shield className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Our Mission</h2>
          </div>
          <Card className="border-gray-200 bg-white">
            <CardContent className="p-6 sm:p-8">
              <p className="text-gray-600 leading-relaxed text-lg">
                Arc Silver aims to democratize access to precious metals by creating a seamless bridge 
                between traditional silver markets and decentralized finance. We believe everyone should 
                have the ability to own and trade silver without intermediaries, storage concerns, or 
                geographic limitations.
              </p>
              <p className="text-gray-600 leading-relaxed text-lg mt-4">
                Our platform leverages Arc Network&apos;s infrastructure to provide instant, low-cost 
                transactions while maintaining full transparency through on-chain proof of reserves. 
                Every ASLV token is backed 1:1 by physical silver stored in audited vaults worldwide.
              </p>
            </CardContent>
          </Card>
        </section>

        {/* Key Features */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <Zap className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Key Features</h2>
          </div>
          
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="border-gray-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-100">
                    <ArrowRightLeft className="h-4 w-4 text-blue-700" />
                  </div>
                  Cross-Chain Bridge
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Seamlessly bridge USDC from Solana to Arc Network using Circle&apos;s CCTP protocol. 
                  Secure, fast, and trustless transfers with full transparency.
                </p>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lime-100">
                    <Coins className="h-4 w-4 text-lime-700" />
                  </div>
                  Silver Swaps
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Instantly swap USDC for ASLV tokens backed by physical silver. Real-time pricing 
                  based on live silver spot rates with minimal spreads.
                </p>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-green-100">
                    <Shield className="h-4 w-4 text-green-700" />
                  </div>
                  Proof of Reserve
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  On-chain verification of silver reserves. Every token is fully backed by physical 
                  silver stored in secure, audited vaults across multiple locations.
                </p>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-100">
                    <Zap className="h-4 w-4 text-purple-700" />
                  </div>
                  Sub-Second Finality
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Arc Network provides near-instant transaction finality. No more waiting for 
                  confirmations - your trades settle in under a second.
                </p>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-100">
                    <Wallet className="h-4 w-4 text-orange-700" />
                  </div>
                  Multi-Wallet Support
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Connect with MetaMask, Phantom, or sign in with email via Privy. Embedded wallets 
                  for both EVM and Solana networks supported.
                </p>
              </CardContent>
            </Card>

            <Card className="border-gray-200 bg-white">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-3 text-lg">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-100">
                    <Globe className="h-4 w-4 text-cyan-700" />
                  </div>
                  Native USDC Gas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-sm">
                  Arc Network uses USDC as native gas token. No need to hold separate tokens for 
                  transaction fees - pay everything in stablecoin.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* How It Works */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <RefreshCw className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">How It Works</h2>
          </div>
          
          <Card className="border-gray-200 bg-white">
            <CardContent className="p-6 sm:p-8 space-y-6">
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime-500 text-white font-bold text-sm">
                  1
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Connect Your Wallet</h3>
                  <p className="text-gray-600 mt-1">
                    Connect with MetaMask or Phantom wallet, or sign in with email to create an 
                    embedded wallet. Both Solana and EVM wallets are supported for the full experience.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime-500 text-white font-bold text-sm">
                  2
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Bridge USDC (Optional)</h3>
                  <p className="text-gray-600 mt-1">
                    If you have USDC on Solana, bridge it to Arc Network using our integrated CCTP bridge. 
                    The process is secure and typically completes within seconds.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime-500 text-white font-bold text-sm">
                  3
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Swap for ASLV</h3>
                  <p className="text-gray-600 mt-1">
                    Use your USDC on Arc Network to purchase ASLV tokens. Each token represents 1 gram 
                    of physical silver stored in our audited vaults.
                  </p>
                </div>
              </div>
              
              <div className="flex gap-4">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lime-500 text-white font-bold text-sm">
                  4
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">Hold or Trade</h3>
                  <p className="text-gray-600 mt-1">
                    Hold your ASLV as a silver investment or trade back to USDC anytime. Your silver 
                    ownership is verified on-chain through our proof of reserve system.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Security & Trust */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <Lock className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Security & Trust</h2>
          </div>
          
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="border-green-200 bg-green-50">
              <CardContent className="p-5 text-center space-y-3">
                <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-green-100">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900">100% Backed</h3>
                <p className="text-sm text-gray-600">
                  Every ASLV token is fully backed by physical silver in audited vaults
                </p>
              </CardContent>
            </Card>
            
            <Card className="border-blue-200 bg-blue-50">
              <CardContent className="p-5 text-center space-y-3">
                <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-blue-100">
                  <Building2 className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Audited Vaults</h3>
                <p className="text-sm text-gray-600">
                  Silver stored in Brinks and Loomis facilities across multiple jurisdictions
                </p>
              </CardContent>
            </Card>
            
            <Card className="border-purple-200 bg-purple-50">
              <CardContent className="p-5 text-center space-y-3">
                <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-purple-100">
                  <Shield className="h-6 w-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Smart Contract Audits</h3>
                <p className="text-sm text-gray-600">
                  Contracts audited by ChainSecurity with full transparency reports available
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Token Information */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <Coins className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Token Information</h2>
          </div>
          
          <Card className="border-gray-200 bg-white overflow-hidden">
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-gray-100">
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Token Name</td>
                    <td className="px-6 py-4 text-gray-600">Arc Silver</td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Symbol</td>
                    <td className="px-6 py-4 text-gray-600">ASLV</td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Network</td>
                    <td className="px-6 py-4 text-gray-600">Arc Network (Testnet)</td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Chain ID</td>
                    <td className="px-6 py-4 font-mono text-gray-600">5042002</td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Backing</td>
                    <td className="px-6 py-4 text-gray-600">1 ASLV = 1 gram physical silver</td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Gas Token</td>
                    <td className="px-6 py-4 text-gray-600">USDC (native)</td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">ASLV Contract</td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-600 break-all">
                      <a 
                        href="https://testnet.arcscan.app/address/0x132701a122d105bceA031B3Be226AfAF90Eea096" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-lime-600 transition-colors"
                      >
                        0x132701a122d105bceA031B3Be226AfAF90Eea096
                      </a>
                    </td>
                  </tr>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">Swap Contract</td>
                    <td className="px-6 py-4 font-mono text-xs text-gray-600 break-all">
                      <a 
                        href="https://testnet.arcscan.app/address/0xc04476076396F2Aa6FC046a6702fed202E5b61f7" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="hover:text-lime-600 transition-colors"
                      >
                        0xc04476076396F2Aa6FC046a6702fed202E5b61f7
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>

        {/* Resources */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <ExternalLink className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Resources</h2>
          </div>
          
          <div className="grid gap-3 sm:grid-cols-2">
            <a 
              href="https://docs.arc.network" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-white hover:border-lime-300 hover:bg-lime-50 transition-colors group"
            >
              <span className="font-medium text-gray-900">Arc Network Documentation</span>
              <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-lime-600" />
            </a>
            
            <a 
              href="https://github.com/circlefin/arc-node" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-white hover:border-lime-300 hover:bg-lime-50 transition-colors group"
            >
              <span className="font-medium text-gray-900">GitHub Repository</span>
              <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-lime-600" />
            </a>
            
            <a 
              href="https://docs.arc.network/arc/references/contract-addresses" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-white hover:border-lime-300 hover:bg-lime-50 transition-colors group"
            >
              <span className="font-medium text-gray-900">Contract Addresses</span>
              <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-lime-600" />
            </a>
            
            <a 
              href="https://6778953.fs1.hubspotusercontent-na1.net/hubfs/6778953/PDFs/ChainSecurity_Circle_CCTP_V2_audit%20(1).pdf" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center justify-between p-4 rounded-xl border border-gray-200 bg-white hover:border-lime-300 hover:bg-lime-50 transition-colors group"
            >
              <span className="font-medium text-gray-900">Security Audit Report</span>
              <ExternalLink className="h-4 w-4 text-gray-400 group-hover:text-lime-600" />
            </a>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-100">
              <CheckCircle2 className="h-5 w-5 text-lime-700" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Frequently Asked Questions</h2>
          </div>
          
          <div className="space-y-4">
            <Card className="border-gray-200 bg-white">
              <CardContent className="p-5">
                <h3 className="font-semibold text-gray-900">What is ASLV?</h3>
                <p className="text-gray-600 mt-2 text-sm">
                  ASLV (Arc Silver) is a silver-backed token where each token represents 1 gram of 
                  physical silver stored in audited vaults. It allows you to own and trade silver 
                  on the blockchain without the hassles of physical storage.
                </p>
              </CardContent>
            </Card>
            
            <Card className="border-gray-200 bg-white">
              <CardContent className="p-5">
                <h3 className="font-semibold text-gray-900">How is the silver price determined?</h3>
                <p className="text-gray-600 mt-2 text-sm">
                  We use real-time silver spot prices from multiple reliable data sources. The price 
                  is updated frequently to reflect current market conditions with minimal spread.
                </p>
              </CardContent>
            </Card>
            
            <Card className="border-gray-200 bg-white">
              <CardContent className="p-5">
                <h3 className="font-semibold text-gray-900">Can I redeem ASLV for physical silver?</h3>
                <p className="text-gray-600 mt-2 text-sm">
                  Physical redemption is planned for future releases. Currently, you can always sell 
                  ASLV back to USDC at the current market rate. The silver backing remains in secure 
                  vaults until redemption features are available.
                </p>
              </CardContent>
            </Card>
            
            <Card className="border-gray-200 bg-white">
              <CardContent className="p-5">
                <h3 className="font-semibold text-gray-900">What wallets are supported?</h3>
                <p className="text-gray-600 mt-2 text-sm">
                  We support MetaMask for EVM/Arc Network, Phantom for Solana, and Privy embedded 
                  wallets for email sign-in. Both desktop and mobile wallets are supported.
                </p>
              </CardContent>
            </Card>
            
            <Card className="border-gray-200 bg-white">
              <CardContent className="p-5">
                <h3 className="font-semibold text-gray-900">Is Arc Silver audited?</h3>
                <p className="text-gray-600 mt-2 text-sm">
                  Yes, our smart contracts are audited by ChainSecurity. The physical silver reserves 
                  are regularly audited by independent third parties, and proof of reserve data is 
                  available on-chain for full transparency.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-8">
          <Card className="border-lime-200 bg-gradient-to-br from-lime-50 to-green-50">
            <CardContent className="p-8 text-center space-y-4">
              <h2 className="text-2xl font-bold text-gray-900">Ready to Get Started?</h2>
              <p className="text-gray-600 max-w-lg mx-auto">
                Connect your wallet and start trading silver-backed tokens on Arc Network today.
              </p>
              <Link href="/">
                <Button className="bg-lime-500 hover:bg-lime-600 text-white px-8">
                  Launch App
                </Button>
              </Link>
            </CardContent>
          </Card>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 bg-white py-8">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Image
                src="/images/arc-logo.jpeg"
                alt="Arc Silver"
                width={24}
                height={24}
                className="rounded-full"
              />
              <span className="text-sm text-gray-500">Arc Silver</span>
            </div>
            <p className="text-xs text-gray-400">
              Built on Arc Network. Powered by Circle CCTP.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
