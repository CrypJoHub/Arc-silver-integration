// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

/**
 * @title ArcSilver (ASLV)
 * @dev Silver-backed token on Arc blockchain
 * 
 * Features:
 * - 4 decimal places (0.0001g precision for silver weight)
 * - Role-based minting (MINTER_ROLE required)
 * - Burnable tokens for redemption
 * - ERC20Permit for gasless approvals
 * 
 * 1 ASLV = 1 gram of physical silver in reserve
 */
contract ArcSilver is ERC20, ERC20Burnable, AccessControl, ERC20Permit {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    
    // 4 decimals for silver gram precision (0.0001g)
    uint8 private constant _decimals = 4;

    constructor(address defaultAdmin, address minter)
        ERC20("ArcSilver", "ASLV")
        ERC20Permit("ArcSilver")
    {
        _grantRole(DEFAULT_ADMIN_ROLE, defaultAdmin);
        _grantRole(MINTER_ROLE, minter);
    }

    function decimals() public pure override returns (uint8) {
        return _decimals;
    }

    /**
     * @dev Mint new ASLV tokens
     * @param to Address to receive tokens
     * @param amount Amount in smallest unit (0.0001g)
     */
    function mint(address to, uint256 amount) public onlyRole(MINTER_ROLE) {
        _mint(to, amount);
    }
    
    /**
     * @dev Mint tokens representing grams of silver
     * @param to Address to receive tokens
     * @param grams Amount in grams (will be converted to 4 decimal places)
     */
    function mintGrams(address to, uint256 grams) public onlyRole(MINTER_ROLE) {
        _mint(to, grams * (10 ** _decimals));
    }
}
