'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Copy, Check } from 'lucide-react'
import { useState } from 'react'

const WALLET_ADDRESS = '0x1d54db8dad178ab0874761fd6e4026fe6b946404'
const TRUNCATED_ADDRESS = '0x1d54...6404'

export default function FundingPage() {
  const [copied, setCopied] = useState(false)

  const copyToClipboard = () => {
    navigator.clipboard.writeText(WALLET_ADDRESS)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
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
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-gray-500 mb-3">Contribute</p>
                  <p className="text-sm text-gray-600">Send to</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <code className="font-mono text-sm sm:text-base font-medium text-gray-900">
                      {TRUNCATED_ADDRESS}
                    </code>
                    <button
                      onClick={copyToClipboard}
                      className="inline-flex items-center gap-2 px-3 py-1.5 text-xs uppercase tracking-wider font-medium text-gray-600 hover:text-gray-900 transition border border-gray-200 rounded"
                    >
                      {copied ? (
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
                  className="w-full rounded-lg bg-gray-900 hover:bg-gray-800 text-white font-mono text-sm uppercase tracking-wider py-3"
                >
                  Contribute
                </Button>

                <p className="text-xs text-gray-500">
                  Accepts USDC and other stablecoins on Arc Network.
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
    </div>
  )
}
