import type { Metadata, Viewport } from 'next'
import { JetBrains_Mono, Inter } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { PrivyClientProvider } from '@/components/providers/privy-provider'
import { ThemeProvider } from '@/components/providers/theme-provider'
import './globals.css'

const jetbrainsMono = JetBrains_Mono({ 
  subsets: ["latin"],
  variable: '--font-mono',
  weight: ['400', '500', '600', '700']
})

const inter = Inter({ 
  subsets: ["latin"],
  variable: '--font-sans'
})

export const metadata: Metadata = {
  title: 'Arc Silver | Cross-Chain Silver Bridge',
  description: 'Bridge USDC from Solana to Arc and swap for ASLV silver-backed tokens. Sub-second finality with proof of reserve verification.',
  keywords: ['silver', 'crypto', 'bridge', 'solana', 'arc', 'USDC', 'precious metals', 'DeFi', 'ASLV'],
  authors: [{ name: 'Arc Silver' }],
  generator: 'v0.app',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
        <body className={`${inter.variable} ${jetbrainsMono.variable} font-mono antialiased bg-background overflow-x-hidden`} suppressHydrationWarning>
        <ThemeProvider>
          <PrivyClientProvider>
            {children}
          </PrivyClientProvider>
        </ThemeProvider>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
