// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title SilverSwapV2
 * @dev Exchange contract for swapping Arc NATIVE USDC to ArcSilver (AGRC) tokens.
 * 
 * Arc Blockchain Native USDC:
 * - USDC is the native gas token on Arc (like ETH on Ethereum)
 * - Users send USDC as msg.value, not as ERC20 transfer
 * - 18 decimals (same as ETH)
 * 
 * This contract implements:
 * - Native USDC swaps (receive via msg.value)
 * - Real-time silver price updates
 * - Atomic swap: USDC received = AGRC minted in same transaction
 * - Emergency pause via owner
 */

interface IArcSilverV2 {
    function mint(address to, uint256 amount) external;
    function burnFrom(address account, uint256 amount) external;
    function balanceOf(address account) external view returns (uint256);
    function allowance(address owner, address spender) external view returns (uint256);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

contract SilverSwapV2 is Ownable, ReentrancyGuard {
    // AGRC token contract
    IArcSilverV2 public silverToken;
    
    // Current price per gram of silver in USDC (18 decimals)
    // Example: $1.00 = 1e18, $0.92 = 0.92e18
    uint256 public silverPriceUsdc;
    
    // Fee in basis points (100 = 1%)
    uint256 public swapFeeBps = 30; // 0.3% default fee
    
    // Treasury address for collecting fees and USDC
    address public treasury;
    
    // Minimum swap: $1 USDC (1e18)
    uint256 public minSwapAmount = 1 * 10**18;
    
    // Maximum swap: $100,000 USDC
    uint256 public maxSwapAmount = 100_000 * 10**18;
    
    // Paused state
    bool public paused;
    
    // Statistics
    uint256 public totalUsdcSwapped;
    uint256 public totalSilverMinted;
    uint256 public totalSilverBurned;
    uint256 public totalFeesCollected;
    
    // Events
    event SwapUsdcForSilver(
        address indexed user,
        uint256 usdcAmount,
        uint256 silverAmount,
        uint256 fee,
        uint256 priceAtSwap
    );
    event SwapSilverForUsdc(
        address indexed user,
        uint256 silverAmount,
        uint256 usdcAmount,
        uint256 fee,
        uint256 priceAtSwap
    );
    event PriceUpdated(uint256 oldPrice, uint256 newPrice);
    event FeeUpdated(uint256 oldFee, uint256 newFee);
    event TreasuryUpdated(address oldTreasury, address newTreasury);
    event Paused(bool isPaused);
    event UsdcWithdrawn(address indexed to, uint256 amount);

    constructor(
        address _silverToken,
        address _treasury,
        address _initialOwner
    ) Ownable(_initialOwner) {
        require(_silverToken != address(0), "Invalid silver token address");
        require(_treasury != address(0), "Invalid treasury address");
        
        silverToken = IArcSilverV2(_silverToken);
        treasury = _treasury;
        
        // Initialize with approximate silver price ($0.92/gram with 18 decimals)
        silverPriceUsdc = 92 * 10**16; // 0.92 * 1e18
    }

    /**
     * @dev Modifier to check if contract is not paused
     */
    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
        _;
    }

    /**
     * @dev Buy AGRC tokens with native USDC.
     * Send USDC as msg.value (Arc native USDC has 18 decimals).
     * 
     * @param minSilverOut Minimum silver tokens expected (slippage protection)
     */
    function buyWithUsdc(uint256 minSilverOut) external payable nonReentrant whenNotPaused {
        uint256 usdcAmount = msg.value;
        
        require(usdcAmount >= minSwapAmount, "Below minimum swap amount");
        require(usdcAmount <= maxSwapAmount, "Exceeds maximum swap amount");
        
        // Calculate fee
        uint256 fee = (usdcAmount * swapFeeBps) / 10000;
        uint256 usdcAfterFee = usdcAmount - fee;
        
        // Calculate silver amount (both have 18 decimals)
        // silverAmount = usdcAfterFee / silverPriceUsdc * 1e18
        uint256 silverAmount = (usdcAfterFee * 10**18) / silverPriceUsdc;
        
        require(silverAmount >= minSilverOut, "Slippage too high");
        require(silverAmount > 0, "Silver amount too small");
        
        // Mint silver tokens to user (atomic swap)
        silverToken.mint(msg.sender, silverAmount);
        
        // Send fee to treasury
        if (fee > 0) {
            (bool feeSuccess, ) = treasury.call{value: fee}("");
            require(feeSuccess, "Fee transfer failed");
            totalFeesCollected += fee;
        }
        
        // Update statistics
        totalUsdcSwapped += usdcAmount;
        totalSilverMinted += silverAmount;
        
        emit SwapUsdcForSilver(msg.sender, usdcAmount, silverAmount, fee, silverPriceUsdc);
    }

    /**
     * @dev Sell AGRC tokens for native USDC.
     * User must approve this contract to spend their AGRC tokens first.
     * 
     * @param silverAmount Amount of silver tokens to sell (18 decimals)
     * @param minUsdcOut Minimum USDC expected (slippage protection)
     */
    function sellForUsdc(uint256 silverAmount, uint256 minUsdcOut) external nonReentrant whenNotPaused {
        require(silverAmount > 0, "Amount must be greater than 0");
        require(silverToken.balanceOf(msg.sender) >= silverAmount, "Insufficient AGRC balance");
        
        // Calculate USDC amount
        // usdcGross = silverAmount * silverPriceUsdc / 1e18
        uint256 usdcGross = (silverAmount * silverPriceUsdc) / 10**18;
        
        // Calculate fee
        uint256 fee = (usdcGross * swapFeeBps) / 10000;
        uint256 usdcAmount = usdcGross - fee;
        
        require(usdcAmount >= minUsdcOut, "Slippage too high");
        require(address(this).balance >= usdcGross, "Insufficient USDC liquidity");
        
        // Transfer AGRC from user to this contract (requires approval)
        bool transferSuccess = silverToken.transferFrom(msg.sender, address(this), silverAmount);
        require(transferSuccess, "AGRC transfer failed");
        
        // Burn the received AGRC tokens
        silverToken.burnFrom(address(this), silverAmount);
        
        // Send USDC to user
        (bool success, ) = msg.sender.call{value: usdcAmount}("");
        require(success, "USDC transfer failed");
        
        // Send fee to treasury
        if (fee > 0) {
            (bool feeSuccess, ) = treasury.call{value: fee}("");
            require(feeSuccess, "Fee transfer failed");
            totalFeesCollected += fee;
        }
        
        // Update statistics
        totalSilverBurned += silverAmount;
        
        emit SwapSilverForUsdc(msg.sender, silverAmount, usdcAmount, fee, silverPriceUsdc);
    }

    /**
     * @dev Get quote for buying silver with USDC.
     */
    function getQuoteBuy(uint256 usdcAmount) external view returns (uint256 silverAmount, uint256 fee) {
        fee = (usdcAmount * swapFeeBps) / 10000;
        uint256 usdcAfterFee = usdcAmount - fee;
        silverAmount = (usdcAfterFee * 10**18) / silverPriceUsdc;
    }

    /**
     * @dev Get quote for selling silver for USDC.
     */
    function getQuoteSell(uint256 silverAmount) external view returns (uint256 usdcAmount, uint256 fee) {
        uint256 usdcGross = (silverAmount * silverPriceUsdc) / 10**18;
        fee = (usdcGross * swapFeeBps) / 10000;
        usdcAmount = usdcGross - fee;
    }

    // ============ Admin Functions ============

    /**
     * @dev Updates the silver price (called by price oracle or owner).
     */
    function updatePrice(uint256 _newPrice) external onlyOwner {
        require(_newPrice > 0, "Invalid price");
        uint256 oldPrice = silverPriceUsdc;
        silverPriceUsdc = _newPrice;
        emit PriceUpdated(oldPrice, _newPrice);
    }

    /**
     * @dev Updates the swap fee.
     */
    function setSwapFee(uint256 _newFeeBps) external onlyOwner {
        require(_newFeeBps <= 500, "Fee too high"); // Max 5%
        uint256 oldFee = swapFeeBps;
        swapFeeBps = _newFeeBps;
        emit FeeUpdated(oldFee, _newFeeBps);
    }

    /**
     * @dev Updates the treasury address.
     */
    function setTreasury(address _newTreasury) external onlyOwner {
        require(_newTreasury != address(0), "Invalid address");
        address oldTreasury = treasury;
        treasury = _newTreasury;
        emit TreasuryUpdated(oldTreasury, _newTreasury);
    }

    /**
     * @dev Sets the silver token address (for upgrades).
     */
    function setSilverToken(address _silverToken) external onlyOwner {
        require(_silverToken != address(0), "Invalid address");
        silverToken = IArcSilverV2(_silverToken);
    }

    /**
     * @dev Pause/unpause the contract.
     */
    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit Paused(_paused);
    }

    /**
     * @dev Withdraw USDC (native) from contract.
     */
    function withdrawUsdc(uint256 amount, address to) external onlyOwner {
        require(to != address(0), "Invalid address");
        require(address(this).balance >= amount, "Insufficient balance");
        (bool success, ) = to.call{value: amount}("");
        require(success, "Transfer failed");
        emit UsdcWithdrawn(to, amount);
    }

    /**
     * @dev Get contract USDC balance.
     */
    function getUsdcBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @dev Receive native USDC (for liquidity deposits).
     */
    receive() external payable {}
}
