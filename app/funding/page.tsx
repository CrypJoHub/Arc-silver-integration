'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Copy, Check, X } from 'lucide-react'
import { useState } from 'react'

const ETHEREUM_ADDRESS = '0x1d54db8dad178ab0874761fd6e4026fe6b946404'
const ETHEREUM_TRUNCATED = '0x1d54...6404'
const SOLANA_ADDRESS = '5uu7MDCXYQoWtGz62VBhpXXUMqSw95yss7rvRLrduKH3'
const SOLANA_TRUNCATED = '5uu7M...duKH3'

export default function FundingPage() {
  const [copied, setCopied] = useState<string | null>(null)
  const [showContributeModal, setShowContributeModal] = useState(false)

  const copyToClipboard = (address: string, type: string) => {
    navigator.clipboard.writeText(address)
    setCopied(type)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Background gradient effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 right-0 w-[300px] sm:w-[450px] lg:w-[600px] h-[300px] sm:h-[450px] lg:h-[600px] bg-lime-100/40 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[250px] sm:w-[375px] lg:w-[500px] h-[250px] sm:h-[375px] lg:h-[500px] bg-gray-100 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="border-b border-gray-200 bg-white/80 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <div className="flex items-center justify-between">
              <Link href="/" className="font-mono text-sm sm:text-base font-semibold text-gray-900">
                Arc Silver
              </Link>
              <nav className="flex gap-8">
                <Link href="/" className="font-mono text-xs uppercase tracking-wider text-gray-600 hover:text-gray-900 transition">
                  Home
                </Link>
                <span className="font-mono text-xs uppercase tracking-wider text-gray-900 font-medium border-b-2 border-lime-600">
                  Funding
                </span>
              </nav>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid gap-12 lg:grid-cols-2 items-start">
            {/* Left Section */}
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-gray-900">
                Funding
              </h1>
              
              <div className="space-y-4 text-gray-600">
                <p className="text-lg">
                  Arc Silver is pioneering a new era of digital asset infrastructure by tokenizing physical silver.
                </p>
                <p>
                  We are supported by mission-aligned partners across the ecosystem, with neutrality and independence built directly into our foundation. Our vision is to bridge traditional precious metals with blockchain technology, creating a transparent and accessible way to own and trade silver.
                </p>
              </div>

              {/* Founder Info */}
              <div className="mt-8 pt-8 border-t border-gray-200 space-y-2">
                <p className="font-mono text-xs uppercase tracking-wider text-gray-500">Founder</p>
                <p className="text-lg font-medium text-gray-900">Joshua Festus</p>
              </div>
            </div>

            {/* Right Section - Contribution Box */}
            <div className="lg:sticky lg:top-24">
              <div className="border border-gray-200 rounded-lg bg-white p-6 sm:p-8 space-y-6">
                {/* Ethereum Address */}
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-gray-500 mb-3">Contribute</p>
                  <p className="text-sm text-gray-600">Ethereum Mainnet</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <code className="font-mono text-sm sm:text-base font-medium text-gray-900">
                      {ETHEREUM_TRUNCATED}
                    </code>
                    <button
                      onClick={() => copyToClipboard(ETHEREUM_ADDRESS, 'ethereum')}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-xs uppercase tracking-wider font-medium text-gray-600 hover:text-gray-900 transition border border-gray-200 rounded"
                    >
                      {copied === 'ethereum' ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Solana Address */}
                <div className="border-t border-gray-200 pt-6">
                  <p className="text-sm text-gray-600">Solana Network</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <code className="font-mono text-sm sm:text-base font-medium text-gray-900">
                      {SOLANA_TRUNCATED}
                    </code>
                    <button
                      onClick={() => copyToClipboard(SOLANA_ADDRESS, 'solana')}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-xs uppercase tracking-wider font-medium text-gray-600 hover:text-gray-900 transition border border-gray-200 rounded"
                    >
                      {copied === 'solana' ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <Button 
                  onClick={() => setShowContributeModal(true)}
                  className="w-full rounded-lg bg-gray-900 hover:bg-gray-800 text-white font-mono text-sm uppercase tracking-wider py-3"
                >
                  Contribute
                </Button>

                <p className="text-xs text-gray-500">
                  Accepts ETH, stablecoins, or any other ERC-20 on Ethereum mainnet and Solana.
                </p>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t border-gray-200 my-16" />

          {/* Partners Section */}
          <div className="space-y-6">
            <p className="font-mono text-xs uppercase tracking-wider text-gray-500">Supported by</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-900">
              Community · Partners · Investors
            </p>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-200 bg-white/50 mt-16 py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-gray-400">
              Powered by Circle CCTP / Arc Network
            </p>
          </div>
        </footer>
      </div>

      {/* Contribute Modal */}
      {showContributeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-lg max-w-md w-full p-6 sm:p-8 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Contribute</h2>
              <button
                onClick={() => setShowContributeModal(false)}
                className="p-2 text-gray-500 hover:text-gray-700 transition"
              >
                <X className="h-5 w-5" />
                <span className="sr-only">Close</span>
              </button>
            </div>

            {/* Description */}
            <p className="text-sm text-gray-600">
              Accepts ETH, stablecoins, or any other ERC-20 on Ethereum mainnet and Solana.
            </p>

            {/* Ethereum Address */}
            <div className="border-t border-gray-200 pt-6">
              <p className="font-mono text-xs uppercase tracking-wider text-gray-500 mb-4">Ethereum Mainnet</p>
              <div className="space-y-3">
                <code className="block break-all font-mono text-sm text-gray-900 bg-gray-50 p-3 rounded border border-gray-200">
                  {ETHEREUM_ADDRESS}
                </code>
                <button
                  onClick={() => copyToClipboard(ETHEREUM_ADDRESS, 'ethereum')}
                  className="w-full py-2.5 px-4 bg-gray-900 hover:bg-gray-800 text-white font-mono text-xs uppercase tracking-wider rounded transition"
                >
                  {copied === 'ethereum' ? (
                    <span className="flex items-center justify-center gap-2">
                      <Check className="h-4 w-4" />
                      Copied
                    </span>
                  ) : (
                    'Copy Address'
                  )}
                </button>
              </div>
            </div>

            {/* Solana Address */}
            <div className="border-t border-gray-200 pt-6">
              <p className="font-mono text-xs uppercase tracking-wider text-gray-500 mb-4">Solana Network</p>
              <div className="space-y-3">
                <code className="block break-all font-mono text-sm text-gray-900 bg-gray-50 p-3 rounded border border-gray-200">
                  {SOLANA_ADDRESS}
                </code>
                <button
                  onClick={() => copyToClipboard(SOLANA_ADDRESS, 'solana')}
                  className="w-full py-2.5 px-4 bg-gray-900 hover:bg-gray-800 text-white font-mono text-xs uppercase tracking-wider rounded transition"
                >
                  {copied === 'solana' ? (
                    <span className="flex items-center justify-center gap-2">
                      <Check className="h-4 w-4" />
                      Copied
                    </span>
                  ) : (
                    'Copy Address'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
