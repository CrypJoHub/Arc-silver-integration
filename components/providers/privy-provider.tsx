'use client'

import { PrivyProvider } from '@privy-io/react-auth'
import type { ReactNode } from 'react'

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || ''

// Arc Testnet chain configuration (chainId: 5042002)
const arcTestnet = {
  id: 5042002,
  name: 'Arc Testnet',
  network: 'arc-testnet',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ['https://rpc.testnet.arc.network'],
    },
  },
  blockExplorers: {
    default: {
      name: 'ArcScan',
      url: 'https://testnet.arcscan.app',
    },
  },
} as const

interface PrivyClientProviderProps {
  children: ReactNode
}

export function PrivyClientProvider({ children }: PrivyClientProviderProps) {
  // If no Privy App ID is configured, just render children without the provider
  if (!PRIVY_APP_ID) {
    return <>{children}</>
  }

  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      config={{
        // Appearance settings
        appearance: {
          theme: 'light',
          accentColor: '#84cc16', // Lime accent to match the app
          logo: '/images/arc-logo.jpeg',
          showWalletLoginFirst: false,
        },
        // Login methods - email and social only (we handle wallet connection separately)
        loginMethods: ['email', 'google', 'twitter'],
        // Embedded wallet configuration - create both EVM and Solana wallets on login
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'all-users',
          },
          solana: {
            createOnLogin: 'all-users',
          },
        },
        // Solana cluster configuration - use devnet by default
        solanaClusters: [
          { name: 'devnet', rpcUrl: 'https://api.devnet.solana.com' },
        ],
        // Chain configuration
        defaultChain: arcTestnet,
        supportedChains: [arcTestnet],
      }}
    >
      {children}
    </PrivyProvider>
  )
}
