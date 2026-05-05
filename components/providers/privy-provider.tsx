'use client'

import { PrivyProvider } from '@privy-io/react-auth'
import type { ReactNode } from 'react'

const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || ''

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
        // Login methods - enable email, social, and wallet options
        loginMethods: ['email', 'wallet', 'google', 'twitter'],
        // Embedded wallet configuration
        embeddedWallets: {
          createOnLogin: 'users-without-wallets',
          requireUserPasswordOnCreate: false,
        },
        // Chain configuration for EVM
        defaultChain: {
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
            public: {
              http: ['https://rpc-testnet.arcnetwork.xyz'],
            },
          },
          blockExplorers: {
            default: {
              name: 'ArcScan',
              url: 'https://testnet.arcscan.app',
            },
          },
        },
        supportedChains: [
          {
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
              public: {
                http: ['https://rpc-testnet.arcnetwork.xyz'],
              },
            },
            blockExplorers: {
              default: {
                name: 'ArcScan',
                url: 'https://testnet.arcscan.app',
              },
            },
          },
        ],
      }}
    >
      {children}
    </PrivyProvider>
  )
}
