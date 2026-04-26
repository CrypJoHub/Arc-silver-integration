// Arc Silver Types

export interface WalletState {
  connected: boolean
  address: string | null
  chain: 'solana' | 'arc' | null
  balance: {
    usdc: number
    silver: number
  }
}

export interface BridgeTransaction {
  id: string
  status: 'pending' | 'attesting' | 'completed' | 'failed'
  amount: number
  sourceChain: 'solana'
  destinationChain: 'arc'
  sourceAddress: string
  destinationAddress: string
  txHashSource: string | null
  txHashDestination: string | null
  attestationHash: string | null
  timestamp: number
  completedAt: number | null
}

export interface SwapTransaction {
  id: string
  status: 'pending' | 'completed' | 'failed'
  usdcAmount: number
  silverAmount: number
  pricePerGram: number
  txHash: string | null
  timestamp: number
  completedAt: number | null
}

export interface SilverPrice {
  priceUsd: number
  change24h: number
  changePercent24h: number
  high24h: number
  low24h: number
  timestamp: number
}

export interface VaultStats {
  totalSilverOunces: number
  totalSilverGrams: number
  tokensMinted: number
  tokensCirculating: number
  collateralizationRatio: number
  lastAuditDate: string
  auditor: string
  vaultLocations: VaultLocation[]
}

export interface VaultLocation {
  id: string
  name: string
  city: string
  country: string
  silverHeld: number
  capacity: number
  lastVerified: string
}

export interface ProofOfReserve {
  verified: boolean
  totalPhysicalSilver: number
  totalTokenizedSilver: number
  ratio: number
  lastUpdated: string
  attestations: Attestation[]
}

export interface Attestation {
  id: string
  auditor: string
  date: string
  silverVerified: number
  signature: string
  documentUrl?: string
  reportUrl?: string
}

// Circle Bridge Types
export interface CircleBridgeConfig {
  sourceChain: 'solana'
  destinationChain: 'arc'
  cctpDomain: {
    solana: number
    arc: number
  }
}

export interface BridgeQuote {
  inputAmount: number
  outputAmount: number
  fee: number
  estimatedTime: number // in seconds
  route: string[]
}

// Smart Contract ABIs (simplified for frontend)
export interface ArcSilverToken {
  name: string
  symbol: string
  decimals: number
  totalSupply: bigint
  vaultAddress: string
}

export interface SilverSwapContract {
  silverTokenAddress: string
  usdcTokenAddress: string
  exchangeRate: number // USDC per gram of silver
  minSwapAmount: number
  maxSwapAmount: number
  paused: boolean
}
