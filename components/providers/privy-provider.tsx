'use client'

import { PrivyProvider } from '@privy-io/react-auth'
import type { ReactNode } from 'react'

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || ''

// Arc Testnet chain configuration
const arcTestnet = {
  id: 1637450,
  name: 'Arc Testnet',
  network: 'arc-testnet',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 6,
  },
  rpcUrls: {
    default: {
      http: ['https://rpc-testnet.arcnetwork.xyz'],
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
      onSuccess={(user) => {
        // User successfully authenticated
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('privy-auth-success', { detail: { user } }))
        }
      }}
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
        // Embedded wallet configuration - create for all users on login
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'all-users',
          },
          showWalletUIs: false, // Disable wallet UI to avoid iframe issues
        },
        // Chain configuration
        defaultChain: arcTestnet,
        supportedChains: [arcTestnet],
        // Disable Solana to avoid connector warnings
        externalWallets: {
          solana: {
            connectors: () => [], // Empty array to disable Solana wallets
          },
        },
        // Custom error handling
        legal: {
          termsAndConditionsUrl: undefined,
          privacyPolicyUrl: undefined,
        },
      }}
    >
      {children}
    </PrivyProvider>
  )
}
