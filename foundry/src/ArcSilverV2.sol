// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title ArcSilverV2 (AGRC)
 * @dev ERC-20 token representing 1 gram of physical silver.
 * 
 * Designed for Arc blockchain with native USDC gas.
 * 
 * Key Features:
 * - 1 token = 1 gram of physical silver
 * - 18 decimals (standard ERC20)
 * - Only owner/minter can mint new tokens
 * - Max supply: 250,000 AGRC (250kg of silver)
 */
contract ArcSilverV2 is ERC20, ERC20Burnable, Ownable, ReentrancyGuard {
    // Max supply: 250,000 tokens (250kg of silver)
    uint256 public constant MAX_SUPPLY = 250_000 * 10**18;
    
    // Minter address (SilverSwap contract)
    address public minter;
    
    // Total grams of silver in physical reserves
    uint256 public totalPhysicalReserves;
    
    // Events
    event MinterUpdated(address indexed oldMinter, address indexed newMinter);
    event ReservesUpdated(uint256 previousReserves, uint256 newReserves);
    event Minted(address indexed to, uint256 amount);
    event Burned(address indexed from, uint256 amount);

    constructor(address _initialOwner) ERC20("Arc Silver", "AGRC") Ownable(_initialOwner) {
        // Set initial reserves to max supply
        totalPhysicalReserves = 250_000;
    }

    /**
     * @dev Sets the minter address (SilverSwap contract).
     */
    function setMinter(address _minter) external onlyOwner {
        address oldMinter = minter;
        minter = _minter;
        emit MinterUpdated(oldMinter, _minter);
    }

    /**
     * @dev Mints tokens to a specified address.
     * Only callable by owner or minter.
     */
    function mint(address to, uint256 amount) external nonReentrant {
        require(msg.sender == owner() || msg.sender == minter, "Not authorized to mint");
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than 0");
        require(totalSupply() + amount <= MAX_SUPPLY, "Exceeds max supply");
        
        _mint(to, amount);
        emit Minted(to, amount);
    }

    /**
     * @dev Burns tokens from caller. Used by SilverSwap for sells.
     */
    function burnFrom(address account, uint256 amount) public override nonReentrant {
        require(msg.sender == owner() || msg.sender == minter, "Not authorized to burn");
        _burn(account, amount);
        emit Burned(account, amount);
    }

    /**
     * @dev Updates total physical reserves.
     */
    function updatePhysicalReserves(uint256 _newReserves) external onlyOwner {
        uint256 previousReserves = totalPhysicalReserves;
        totalPhysicalReserves = _newReserves;
        emit ReservesUpdated(previousReserves, _newReserves);
    }

    /**
     * @dev Returns the collateralization ratio (100% = 10000).
     */
    function getCollateralizationRatio() external view returns (uint256) {
        if (totalSupply() == 0) return 10000;
        return (totalPhysicalReserves * 10**18 * 10000) / totalSupply();
    }
}
