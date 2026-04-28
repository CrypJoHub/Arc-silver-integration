/**
 * Arc Smart Contract Configuration
 * 
 * Contains ABIs and addresses for the deployed contracts on Arc Testnet.
 * 
 * Deployment Requirements:
 * - Use Foundry or Hardhat for deployment
 * - Consider using Circle Templates (SmartContractPlatformClient)
 * - Ensure contracts are verified on Arc's block explorer
 */

// Contract Addresses - Arc Testnet
// Official Arc Testnet contract addresses from docs.arc.network
export const CONTRACT_ADDRESSES = {
  // ArcSilver ERC-20 Token (ASLV) - Custom token for this app
  // Note: This would need to be deployed for production use
  arcSilver: '0x0000000000000000000000000000000000000000',
  
  // SilverSwap Exchange - Custom contract for this app
  // Note: This would need to be deployed for production use
  silverSwap: '0x0000000000000000000000000000000000000000',
  
  // USDC is the NATIVE currency on Arc (like ETH on Ethereum)
  // It is NOT an ERC-20 token - use eth_getBalance to fetch balance
  // This address is only used for display purposes
  usdc: 'native',
  
  // EURC on Arc Testnet (Official Circle EURC)
  eurc: '0x89B50855Aa3bE2F677cD6303Cec089B5F319D72a',
  
  // CCTP TokenMessenger for cross-chain transfers
  cctpTokenMessenger: '0x8FE6B999Dc680CcFDD5Bf7EB0974218be2542DAA',
  
  // Multicall3 for batched reads
  multicall3: '0xcA11bde05977b3631167028862bE2a173976CA11',
  
  // Permit2 for token approvals
  permit2: '0x000000000022D473030F116dDEE9F6B43aC78BA3',
  
  // Price Oracle (placeholder - would use Chainlink on mainnet)
  priceOracle: '0x0000000000000000000000000000000000000000',
  
  // Treasury Multisig (placeholder)
  treasury: '0x0000000000000000000000000000000000000000',
  
  // Proof of Reserve Oracle (placeholder)
  proofOfReserve: '0x0000000000000000000000000000000000000000',
}

// Simplified ABIs for frontend interaction
export const ARC_SILVER_ABI = [
  // Read functions
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function totalPhysicalReserves() view returns (uint256)',
  'function getCollateralizationRatio() view returns (uint256)',
  'function vaultAddress() view returns (address)',
  
  // Write functions
  'function transfer(address to, uint256 amount) returns (bool)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transferFrom(address from, address to, uint256 amount) returns (bool)',
  'function burnForRedemption(uint256 amount)',
  
  // Events
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Approval(address indexed owner, address indexed spender, uint256 value)',
  'event MintedToUser(address indexed user, uint256 amount, string reason)',
  'event BurnedFromUser(address indexed user, uint256 amount, string reason)',
  'event ReservesUpdated(uint256 previousReserves, uint256 newReserves)',
] as const

export const SILVER_SWAP_ABI = [
  // Read functions
  'function usdc() view returns (address)',
  'function silverToken() view returns (address)',
  'function silverPriceUsdc() view returns (uint256)',
  'function swapFeeBps() view returns (uint256)',
  'function minSwapAmount() view returns (uint256)',
  'function maxSwapAmount() view returns (uint256)',
  'function totalUsdcSwapped() view returns (uint256)',
  'function totalSilverMinted() view returns (uint256)',
  'function totalFeesCollected() view returns (uint256)',
  'function getQuoteUsdcToSilver(uint256 usdcAmount) view returns (uint256 silverAmount, uint256 fee)',
  'function getQuoteSilverToUsdc(uint256 silverAmount) view returns (uint256 usdcAmount, uint256 fee)',
  
  // Write functions
  'function swapUsdcForSilver(uint256 usdcAmount, uint256 minSilverOut)',
  'function swapSilverForUsdc(uint256 silverAmount, uint256 minUsdcOut)',
  
  // Events
  'event Swap(address indexed user, uint256 usdcAmount, uint256 silverAmount, uint256 fee, uint256 priceAtSwap)',
  'event PriceUpdated(uint256 oldPrice, uint256 newPrice)',
] as const

export const USDC_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address account) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 amount) returns (bool)',
  'function transfer(address to, uint256 amount) returns (bool)',
] as const

/**
 * Arc Network Configuration
 * 
 * Arc is EVM-compatible with these unique features:
 * - Native USDC Gas: Users pay gas in USDC, no ETH needed
 * - Sub-second Finality: Transactions confirm in under 1 second
 * - Deterministic Execution: Predictable transaction outcomes
 */
export const ARC_TESTNET = {
  chainId: 5042002,
  chainIdHex: '0x4ce0d2',
  name: 'Arc Testnet',
  rpcUrl: 'https://rpc.testnet.arc.network',
  rpcUrlAlternatives: [
    'https://rpc.blockdaemon.testnet.arc.network',
    'https://rpc.drpc.testnet.arc.network',
    'https://rpc.quicknode.testnet.arc.network',
  ],
  wsUrl: 'wss://rpc.testnet.arc.network',
  wsUrlAlternatives: [
    'wss://rpc.drpc.testnet.arc.network',
    'wss://rpc.quicknode.testnet.arc.network',
  ],
  blockExplorer: 'https://testnet.arcscan.app',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 18,
  },
  features: {
    nativeUsdcGas: true,
    subSecondFinality: true,
    deterministicExecution: true,
    averageBlockTime: 400, // ms
    finalityTime: 800, // ms
  },
}

export const ARC_MAINNET = {
  chainId: 5042001,
  chainIdHex: '0x4ce0d1',
  name: 'Arc',
  rpcUrl: 'https://rpc.arc.network',
  wsUrl: 'wss://ws.arc.network',
  blockExplorer: 'https://arcscan.app',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 18,
  },
  features: {
    nativeUsdcGas: true,
    subSecondFinality: true,
    deterministicExecution: true,
    averageBlockTime: 400, // ms
    finalityTime: 800, // ms
  },
}

// Current active network
export const ACTIVE_NETWORK = ARC_TESTNET

/**
 * Helper to add Arc network to wallet
 */
export async function addArcNetwork(provider: {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}): Promise<boolean> {
  try {
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: ACTIVE_NETWORK.chainIdHex,
        chainName: ACTIVE_NETWORK.name,
        nativeCurrency: ACTIVE_NETWORK.nativeCurrency,
        rpcUrls: [ACTIVE_NETWORK.rpcUrl],
        blockExplorerUrls: [ACTIVE_NETWORK.blockExplorer],
      }],
    })
    return true
  } catch (error) {
    console.error('Failed to add Arc network:', error)
    return false
  }
}

/**
 * Helper to switch to Arc network
 */
export async function switchToArcNetwork(provider: {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
}): Promise<boolean> {
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: ACTIVE_NETWORK.chainIdHex }],
    })
    return true
  } catch (error: unknown) {
    // If chain not added, add it
    if ((error as { code?: number }).code === 4902) {
      return addArcNetwork(provider)
    }
    console.error('Failed to switch to Arc network:', error)
    return false
  }
}
