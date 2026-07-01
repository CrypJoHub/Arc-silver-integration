'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'

export default function FundingPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Clean minimal background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute top-0 right-0 w-[300px] sm:w-[450px] lg:w-[600px] h-[300px] sm:h-[450px] lg:h-[600px] bg-lime-100/40 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[250px] sm:w-[375px] lg:w-[500px] h-[250px] sm:h-[375px] lg:h-[500px] bg-gray-100 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <Link href="/">
              <Button variant="ghost" size="sm" className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Back</span>
              </Button>
            </Link>
            <h1 className="font-mono text-sm sm:text-base font-semibold text-gray-900">Funding</h1>
            <div className="w-12" /> {/* Spacer for layout */}
          </div>
        </header>

        {/* Main Content */}
        <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <section className="mb-12">
            <div className="mx-auto max-w-3xl space-y-8">
              {/* Hero Section */}
              <div className="text-center space-y-4">
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900">
                  Funding
                </h2>
                <p className="text-base sm:text-lg text-gray-600">
                  Information about funding and investment opportunities will be available soon.
                </p>
              </div>

              {/* Placeholder Content */}
              <div className="rounded-lg border border-gray-200 bg-white p-8 text-center space-y-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-lime-100 mx-auto">
                  <svg className="h-8 w-8 text-lime-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900">
                  Funding Details Coming Soon
                </h3>
                <p className="text-gray-600">
                  This page is currently under development. Check back later for funding information.
                </p>
              </div>

              {/* Link Back */}
              <div className="flex justify-center pt-4">
                <Link href="/">
                  <Button className="gap-2 rounded-full px-6 bg-gray-900 hover:bg-gray-800 text-white">
                    <ArrowLeft className="h-4 w-4" />
                    Return Home
                  </Button>
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-200 bg-white/50 py-8 mt-12">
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
