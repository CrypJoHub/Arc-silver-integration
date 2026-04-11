// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title SilverSwap
 * @dev Exchange contract for swapping Arc native USDC to ArcSilver (ASLV) tokens.
 * 
 * Arc Blockchain Features:
 * - Native USDC gas: Users pay gas in USDC, no separate gas token needed
 * - Sub-second finality: Transactions confirm in under 1 second
 * - Deterministic execution: Predictable transaction outcomes
 * 
 * This contract implements:
 * - Real-time silver price oracle integration
 * - Slippage protection
 * - Emergency pause functionality
 */
contract SilverSwap is Ownable, ReentrancyGuard, Pausable {
    using SafeERC20 for IERC20;

    // Token addresses
    IERC20 public immutable usdc;
    IERC20 public immutable silverToken;
    
    // Price oracle for XAG/USD
    address public priceOracle;
    
    // Current price per gram of silver in USDC (6 decimals, matching USDC)
    uint256 public silverPriceUsdc;
    
    // Fee in basis points (100 = 1%)
    uint256 public swapFeeBps = 30; // 0.3% default fee
    
    // Treasury address for collecting fees
    address public treasury;
    
    // Minimum and maximum swap amounts (in USDC, 6 decimals)
    uint256 public minSwapAmount = 10 * 1e6;      // $10 minimum
    uint256 public maxSwapAmount = 100000 * 1e6;  // $100,000 maximum
    
    // Total volume statistics
    uint256 public totalUsdcSwapped;
    uint256 public totalSilverMinted;
    uint256 public totalFeesCollected;
    
    // Events
    event Swap(
        address indexed user,
        uint256 usdcAmount,
        uint256 silverAmount,
        uint256 fee,
        uint256 priceAtSwap
    );
    event PriceUpdated(uint256 oldPrice, uint256 newPrice);
    event FeeUpdated(uint256 oldFee, uint256 newFee);
    event TreasuryUpdated(address oldTreasury, address newTreasury);
    event OracleUpdated(address oldOracle, address newOracle);
    event LimitsUpdated(uint256 newMin, uint256 newMax);

    constructor(
        address _usdc,
        address _silverToken,
        address _treasury,
        address _initialOwner
    ) Ownable(_initialOwner) {
        require(_usdc != address(0), "Invalid USDC address");
        require(_silverToken != address(0), "Invalid silver token address");
        require(_treasury != address(0), "Invalid treasury address");
        
        usdc = IERC20(_usdc);
        silverToken = IERC20(_silverToken);
        treasury = _treasury;
        
        // Initialize with approximate silver price ($28.50/oz = ~$0.92/gram)
        silverPriceUsdc = 920000; // $0.92 with 6 decimals
    }

    /**
     * @dev Swaps USDC for ArcSilver (ASLV) tokens.
     * 
     * @param usdcAmount Amount of USDC to swap (6 decimals)
     * @param minSilverOut Minimum silver tokens expected (slippage protection)
     * 
     * Arc Native USDC Gas Note:
     * This function is designed to work with Arc's native USDC gas.
     * Users don't need ETH or any other gas token.
     */
    function swapUsdcForSilver(
        uint256 usdcAmount,
        uint256 minSilverOut
    ) external nonReentrant whenNotPaused {
        require(usdcAmount >= minSwapAmount, "Below minimum swap amount");
        require(usdcAmount <= maxSwapAmount, "Exceeds maximum swap amount");
        
        // Calculate fee
        uint256 fee = (usdcAmount * swapFeeBps) / 10000;
        uint256 usdcAfterFee = usdcAmount - fee;
        
        // Calculate silver amount
        // usdcAfterFee has 6 decimals, silverPriceUsdc has 6 decimals
        // silverToken has 4 decimals
        // silverAmount = (usdcAfterFee * 10^4) / silverPriceUsdc
        uint256 silverAmount = (usdcAfterFee * 1e4) / silverPriceUsdc;
        
        require(silverAmount >= minSilverOut, "Slippage too high");
        require(
            silverToken.balanceOf(address(this)) >= silverAmount,
            "Insufficient silver liquidity"
        );
        
        // Transfer USDC from user
        usdc.safeTransferFrom(msg.sender, address(this), usdcAmount);
        
        // Send fee to treasury
        if (fee > 0) {
            usdc.safeTransfer(treasury, fee);
            totalFeesCollected += fee;
        }
        
        // Send silver tokens to user
        silverToken.safeTransfer(msg.sender, silverAmount);
        
        // Update statistics
        totalUsdcSwapped += usdcAmount;
        totalSilverMinted += silverAmount;
        
        emit Swap(msg.sender, usdcAmount, silverAmount, fee, silverPriceUsdc);
    }

    /**
     * @dev Swaps ArcSilver (ASLV) back to USDC.
     * 
     * @param silverAmount Amount of silver tokens to swap (4 decimals)
     * @param minUsdcOut Minimum USDC expected (slippage protection)
     */
    function swapSilverForUsdc(
        uint256 silverAmount,
        uint256 minUsdcOut
    ) external nonReentrant whenNotPaused {
        require(silverAmount > 0, "Amount must be greater than 0");
        
        // Calculate USDC amount
        // silverAmount has 4 decimals, silverPriceUsdc has 6 decimals
        // usdcAmount = (silverAmount * silverPriceUsdc) / 10^4
        uint256 usdcGross = (silverAmount * silverPriceUsdc) / 1e4;
        
        // Calculate fee
        uint256 fee = (usdcGross * swapFeeBps) / 10000;
        uint256 usdcAmount = usdcGross - fee;
        
        require(usdcAmount >= minUsdcOut, "Slippage too high");
        require(
            usdc.balanceOf(address(this)) >= usdcGross,
            "Insufficient USDC liquidity"
        );
        
        // Transfer silver from user
        silverToken.safeTransferFrom(msg.sender, address(this), silverAmount);
        
        // Send USDC to user
        usdc.safeTransfer(msg.sender, usdcAmount);
        
        // Send fee to treasury
        if (fee > 0) {
            usdc.safeTransfer(treasury, fee);
            totalFeesCollected += fee;
        }
        
        emit Swap(msg.sender, usdcAmount, silverAmount, fee, silverPriceUsdc);
    }

    /**
     * @dev Gets a quote for swapping USDC to silver.
     */
    function getQuoteUsdcToSilver(uint256 usdcAmount) 
        external 
        view 
        returns (uint256 silverAmount, uint256 fee) 
    {
        fee = (usdcAmount * swapFeeBps) / 10000;
        uint256 usdcAfterFee = usdcAmount - fee;
        silverAmount = (usdcAfterFee * 1e4) / silverPriceUsdc;
    }

    /**
     * @dev Gets a quote for swapping silver to USDC.
     */
    function getQuoteSilverToUsdc(uint256 silverAmount) 
        external 
        view 
        returns (uint256 usdcAmount, uint256 fee) 
    {
        uint256 usdcGross = (silverAmount * silverPriceUsdc) / 1e4;
        fee = (usdcGross * swapFeeBps) / 10000;
        usdcAmount = usdcGross - fee;
    }

    // ============ Admin Functions ============

    /**
     * @dev Updates the silver price.
     * In production, this would be called by a price oracle.
     */
    function updatePrice(uint256 _newPrice) external {
        require(
            msg.sender == priceOracle || msg.sender == owner(),
            "Not authorized"
        );
        require(_newPrice > 0, "Invalid price");
        
        uint256 oldPrice = silverPriceUsdc;
        silverPriceUsdc = _newPrice;
        emit PriceUpdated(oldPrice, _newPrice);
    }

    /**
     * @dev Sets the price oracle address.
     */
    function setOracle(address _oracle) external onlyOwner {
        address oldOracle = priceOracle;
        priceOracle = _oracle;
        emit OracleUpdated(oldOracle, _oracle);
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
     * @dev Updates swap limits.
     */
    function setSwapLimits(uint256 _min, uint256 _max) external onlyOwner {
        require(_min < _max, "Invalid limits");
        minSwapAmount = _min;
        maxSwapAmount = _max;
        emit LimitsUpdated(_min, _max);
    }

    /**
     * @dev Emergency pause.
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Resume operations.
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Withdraw liquidity (emergency).
     */
    function withdrawLiquidity(
        address token,
        uint256 amount,
        address to
    ) external onlyOwner {
        require(to != address(0), "Invalid address");
        IERC20(token).safeTransfer(to, amount);
    }
}
