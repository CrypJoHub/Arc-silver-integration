// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title SilverSwap
 * @dev Exchange contract for swapping USDC <-> ASLV (ArcSilver)
 * 
 * On Arc blockchain, USDC is the native gas token (like ETH on Ethereum).
 * This contract receives native USDC via msg.value for buying silver,
 * and sends native USDC back when selling silver.
 * 
 * The contract holds:
 * - Native USDC (received from silver purchases)
 * - ASLV tokens (for distribution to buyers)
 */
contract SilverSwap is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable silverToken; // ASLV token
    
    // Price oracle (simplified - in production use Chainlink)
    uint256 public silverPriceUsd; // Price per gram in USD with 6 decimals (e.g., 32000000 = $32.00)
    
    // Fee percentage (basis points, 100 = 1%)
    uint256 public feeBps = 50; // 0.5% default fee
    
    // Events
    event SilverPurchased(address indexed buyer, uint256 usdcAmount, uint256 silverAmount);
    event SilverSold(address indexed seller, uint256 silverAmount, uint256 usdcAmount);
    event PriceUpdated(uint256 newPrice);
    event FeeUpdated(uint256 newFeeBps);
    event FundsWithdrawn(address indexed to, uint256 amount);
    event SilverDeposited(uint256 amount);

    constructor(
        address _silverToken,
        uint256 _initialPrice
    ) Ownable(msg.sender) {
        silverToken = IERC20(_silverToken);
        silverPriceUsd = _initialPrice;
    }

    /**
     * @dev Buy ASLV with native USDC
     * User sends USDC as msg.value, receives ASLV tokens
     * @param minSilverOut Minimum silver tokens to receive (slippage protection)
     */
    function buyWithNativeUsdc(uint256 minSilverOut) external payable nonReentrant {
        require(msg.value > 0, "Must send USDC");
        
        // Calculate silver amount: USDC (18 decimals) -> Silver (4 decimals)
        // msg.value is in wei (18 decimals), silverPriceUsd is in 6 decimals
        // Result should be in 4 decimals
        uint256 usdcAmount6 = msg.value / 1e12; // Convert 18 decimals to 6 decimals
        uint256 silverAmount = (usdcAmount6 * 1e4) / silverPriceUsd; // Convert to 4 decimal silver
        
        // Apply fee
        uint256 fee = (silverAmount * feeBps) / 10000;
        uint256 silverOut = silverAmount - fee;
        
        require(silverOut >= minSilverOut, "Slippage exceeded");
        require(silverToken.balanceOf(address(this)) >= silverOut, "Insufficient silver liquidity");
        
        // Transfer silver to buyer
        silverToken.safeTransfer(msg.sender, silverOut);
        
        emit SilverPurchased(msg.sender, msg.value, silverOut);
    }

    /**
     * @dev Sell ASLV for native USDC
     * User sends ASLV tokens, receives native USDC
     * @param silverAmount Amount of silver tokens to sell
     * @param minUsdcOut Minimum USDC to receive (slippage protection)
     */
    function sellForNativeUsdc(uint256 silverAmount, uint256 minUsdcOut) external nonReentrant {
        require(silverAmount > 0, "Must sell some silver");
        
        // Calculate USDC amount: Silver (4 decimals) -> USDC (18 decimals)
        uint256 usdcAmount6 = (silverAmount * silverPriceUsd) / 1e4; // Result in 6 decimals
        uint256 usdcAmount = usdcAmount6 * 1e12; // Convert to 18 decimals
        
        // Apply fee
        uint256 fee = (usdcAmount * feeBps) / 10000;
        uint256 usdcOut = usdcAmount - fee;
        
        require(usdcOut >= minUsdcOut, "Slippage exceeded");
        require(address(this).balance >= usdcOut, "Insufficient USDC liquidity");
        
        // Transfer silver from seller to contract
        silverToken.safeTransferFrom(msg.sender, address(this), silverAmount);
        
        // Send native USDC to seller
        (bool success, ) = payable(msg.sender).call{value: usdcOut}("");
        require(success, "USDC transfer failed");
        
        emit SilverSold(msg.sender, silverAmount, usdcOut);
    }

    /**
     * @dev Update silver price (owner only)
     * @param newPrice New price per gram in USD with 6 decimals
     */
    function updatePrice(uint256 newPrice) external onlyOwner {
        require(newPrice > 0, "Price must be positive");
        silverPriceUsd = newPrice;
        emit PriceUpdated(newPrice);
    }

    /**
     * @dev Update fee (owner only)
     * @param newFeeBps New fee in basis points (max 500 = 5%)
     */
    function updateFee(uint256 newFeeBps) external onlyOwner {
        require(newFeeBps <= 500, "Fee too high");
        feeBps = newFeeBps;
        emit FeeUpdated(newFeeBps);
    }

    /**
     * @dev Deposit silver tokens for liquidity (owner only)
     * @param amount Amount of silver tokens to deposit
     */
    function depositSilver(uint256 amount) external onlyOwner {
        silverToken.safeTransferFrom(msg.sender, address(this), amount);
        emit SilverDeposited(amount);
    }

    /**
     * @dev Withdraw native USDC (owner only)
     * @param to Address to send USDC to
     * @param amount Amount to withdraw
     */
    function withdrawUsdc(address to, uint256 amount) external onlyOwner {
        require(address(this).balance >= amount, "Insufficient balance");
        (bool success, ) = payable(to).call{value: amount}("");
        require(success, "Transfer failed");
        emit FundsWithdrawn(to, amount);
    }

    /**
     * @dev Withdraw silver tokens (owner only)
     * @param to Address to send silver to
     * @param amount Amount to withdraw
     */
    function withdrawSilver(address to, uint256 amount) external onlyOwner {
        silverToken.safeTransfer(to, amount);
    }

    /**
     * @dev Get contract balances
     */
    function getBalances() external view returns (uint256 usdcBalance, uint256 silverBalance) {
        return (address(this).balance, silverToken.balanceOf(address(this)));
    }

    /**
     * @dev Calculate expected silver output for a given USDC input
     */
    function calculateSilverOutput(uint256 usdcAmount) external view returns (uint256) {
        uint256 usdcAmount6 = usdcAmount / 1e12;
        uint256 silverAmount = (usdcAmount6 * 1e4) / silverPriceUsd;
        uint256 fee = (silverAmount * feeBps) / 10000;
        return silverAmount - fee;
    }

    /**
     * @dev Calculate expected USDC output for a given silver input
     */
    function calculateUsdcOutput(uint256 silverAmount) external view returns (uint256) {
        uint256 usdcAmount6 = (silverAmount * silverPriceUsd) / 1e4;
        uint256 usdcAmount = usdcAmount6 * 1e12;
        uint256 fee = (usdcAmount * feeBps) / 10000;
        return usdcAmount - fee;
    }

    // Receive native USDC
    receive() external payable {}
}
