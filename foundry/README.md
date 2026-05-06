# ArcSilver V2 - Foundry Deployment

Smart contracts for ArcSilver (AGRC) token and SilverSwap exchange, designed for Arc's native USDC model.

## Contracts

### ArcSilverV2.sol
- ERC-20 token representing 1 gram of physical silver
- Symbol: AGRC
- Decimals: 18 (standard ERC20)
- Max Supply: 250,000 AGRC (250kg of silver)

### SilverSwapV2.sol
- Exchange contract for swapping native USDC to AGRC
- **Native USDC**: Accepts USDC via `msg.value` (not ERC20 transfer)
- Atomic swaps: USDC received = AGRC minted in same transaction
- 0.3% swap fee (configurable)

## Prerequisites

1. Install Foundry:
```bash
curl -L https://foundry.paradigm.xyz | bash
foundryup
```

2. Install dependencies:
```bash
cd foundry
forge install OpenZeppelin/openzeppelin-contracts
forge install foundry-rs/forge-std
```

## Deployment

### 1. Set Environment Variables
```bash
export PRIVATE_KEY=<your_private_key>
export TREASURY_ADDRESS=<treasury_address>
```

### 2. Deploy to Arc Testnet
```bash
forge script script/Deploy.s.sol:DeployScript \
  --rpc-url https://rpc.testnet.arc.network \
  --broadcast \
  --verify
```

### 3. Quick Deploy (deployer as treasury)
```bash
forge script script/Deploy.s.sol:DeployOnlyScript \
  --rpc-url https://rpc.testnet.arc.network \
  --broadcast
```

## Arc Testnet Details
- **Chain ID**: 5042002
- **RPC URL**: https://rpc.testnet.arc.network
- **Explorer**: https://testnet.arcscan.app
- **Native Token**: USDC (18 decimals)

## Post-Deployment

1. Update `/lib/contracts.ts` with new contract addresses
2. Fund SilverSwapV2 with USDC for sell liquidity
3. Update silver price via `silverSwap.updatePrice(newPrice)`

## Contract Interaction

### Buy AGRC with USDC
```solidity
// Send USDC as msg.value
silverSwap.buyWithUsdc{value: usdcAmount}(minSilverOut);
```

### Sell AGRC for USDC
```solidity
// First approve SilverSwap to spend your AGRC
silverToken.approve(silverSwapAddress, silverAmount);
// Then sell
silverSwap.sellForUsdc(silverAmount, minUsdcOut);
```

### Get Quote
```solidity
// Get buy quote
(uint256 silverOut, uint256 fee) = silverSwap.getQuoteBuy(usdcAmount);

// Get sell quote
(uint256 usdcOut, uint256 fee) = silverSwap.getQuoteSell(silverAmount);
```

## Testing

```bash
forge test -vvv
```

## License

MIT
