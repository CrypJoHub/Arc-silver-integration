/**
 * Arc Smart Contract Configuration
 * 
 * Contains ABIs and addresses for the deployed contracts on Arc.
 * 
 * Deployment Requirements:
 * - Use Foundry or Hardhat for deployment
 * - Consider using Circle Templates (SmartContractPlatformClient)
 * - Ensure contracts are verified on Arc's block explorer
 */

// Contract Addresses (would be set after deployment)
export const CONTRACT_ADDRESSES = {
  // DominionSilver ERC-20 Token
  dominionSilver: '0x0000000000000000000000000000000000000000', // To be deployed
  
  // SilverSwap Exchange
  silverSwap: '0x0000000000000000000000000000000000000000', // To be deployed
  
  // Native USDC on Arc
  usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
  
  // Price Oracle
  priceOracle: '0x0000000000000000000000000000000000000000', // To be deployed
  
  // Treasury
  treasury: '0x0000000000000000000000000000000000000000', // Multisig
}

// Simplified ABIs for frontend interaction
export const DOMINION_SILVER_ABI = [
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
export const ARC_NETWORK = {
  chainId: 1270, // Hypothetical Arc Chain ID
  name: 'Arc',
  rpcUrl: 'https://rpc.arc.network',
  blockExplorer: 'https://explorer.arc.network',
  nativeCurrency: {
    name: 'USDC',
    symbol: 'USDC',
    decimals: 6,
  },
  features: {
    nativeUsdcGas: true,
    subSecondFinality: true,
    deterministicExecution: true,
  },
}

/**
 * Deployment Script (Foundry/Hardhat)
 * 
 * Example deployment using Foundry:
 * 
 * ```solidity
 * // script/Deploy.s.sol
 * pragma solidity ^0.8.20;
 * 
 * import "forge-std/Script.sol";
 * import "../src/DominionSilver.sol";
 * import "../src/SilverSwap.sol";
 * 
 * contract DeployScript is Script {
 *     function run() external {
 *         uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
 *         address deployer = vm.addr(deployerPrivateKey);
 *         address usdc = 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48;
 *         
 *         vm.startBroadcast(deployerPrivateKey);
 *         
 *         // Deploy DominionSilver
 *         DominionSilver silver = new DominionSilver(
 *             deployer, // vault address
 *             deployer  // admin
 *         );
 *         
 *         // Deploy SilverSwap
 *         SilverSwap swap = new SilverSwap(
 *             usdc,
 *             address(silver),
 *             deployer, // treasury
 *             deployer  // owner
 *         );
 *         
 *         vm.stopBroadcast();
 *         
 *         console.log("DominionSilver:", address(silver));
 *         console.log("SilverSwap:", address(swap));
 *     }
 * }
 * ```
 */
