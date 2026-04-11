// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title ArcSilver
 * @dev ERC-20 token representing 1 gram of physical silver.
 * 
 * This contract is designed for the Arc blockchain and follows
 * Circle Templates standards for pre-audited security.
 * 
 * Key Features:
 * - 1 token = 1 gram of physical silver
 * - Only the Vault (MINTER_ROLE) can mint new tokens
 * - Supports native USDC gas on Arc
 * - Pausable for emergency situations
 * 
 * Deployed on Arc Testnet: Chain ID 1270
 */
contract ArcSilver is ERC20, ERC20Burnable, ERC20Pausable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    
    // The vault address that holds physical silver
    address public vaultAddress;
    
    // Proof of Reserve oracle address
    address public proofOfReserveOracle;
    
    // Total grams of silver in physical reserves
    uint256 public totalPhysicalReserves;
    
    // Events
    event VaultAddressUpdated(address indexed oldVault, address indexed newVault);
    event ProofOfReserveOracleUpdated(address indexed oldOracle, address indexed newOracle);
    event ReservesUpdated(uint256 previousReserves, uint256 newReserves);
    event MintedToUser(address indexed user, uint256 amount, string reason);
    event BurnedFromUser(address indexed user, uint256 amount, string reason);

    constructor(
        address _vaultAddress,
        address _defaultAdmin
    ) ERC20("Arc Silver", "ASLV") {
        require(_vaultAddress != address(0), "Invalid vault address");
        require(_defaultAdmin != address(0), "Invalid admin address");
        
        vaultAddress = _vaultAddress;
        
        _grantRole(DEFAULT_ADMIN_ROLE, _defaultAdmin);
        _grantRole(MINTER_ROLE, _vaultAddress);
        _grantRole(PAUSER_ROLE, _defaultAdmin);
    }

    /**
     * @dev Returns the number of decimals.
     * Using 4 decimals to represent 0.0001 grams precision.
     */
    function decimals() public pure override returns (uint8) {
        return 4;
    }

    /**
     * @dev Mints tokens to a specified address.
     * Only callable by addresses with MINTER_ROLE (the Vault).
     * 
     * @param to The address to mint tokens to
     * @param amount The amount of tokens to mint (in smallest unit)
     */
    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) {
        require(to != address(0), "Cannot mint to zero address");
        require(amount > 0, "Amount must be greater than 0");
        
        // Ensure minting doesn't exceed physical reserves
        require(
            totalSupply() + amount <= totalPhysicalReserves * (10 ** decimals()),
            "Cannot mint more than physical reserves"
        );
        
        _mint(to, amount);
        emit MintedToUser(to, amount, "Standard mint");
    }

    /**
     * @dev Burns tokens from caller's balance.
     * Used when user redeems silver.
     */
    function burnForRedemption(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        _burn(msg.sender, amount);
        emit BurnedFromUser(msg.sender, amount, "Redemption");
    }

    /**
     * @dev Updates the vault address.
     * Only callable by admin.
     */
    function setVaultAddress(address _newVault) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_newVault != address(0), "Invalid vault address");
        
        address oldVault = vaultAddress;
        
        // Revoke MINTER_ROLE from old vault
        _revokeRole(MINTER_ROLE, oldVault);
        
        // Grant MINTER_ROLE to new vault
        _grantRole(MINTER_ROLE, _newVault);
        
        vaultAddress = _newVault;
        emit VaultAddressUpdated(oldVault, _newVault);
    }

    /**
     * @dev Updates the Proof of Reserve oracle address.
     */
    function setProofOfReserveOracle(address _oracle) external onlyRole(DEFAULT_ADMIN_ROLE) {
        address oldOracle = proofOfReserveOracle;
        proofOfReserveOracle = _oracle;
        emit ProofOfReserveOracleUpdated(oldOracle, _oracle);
    }

    /**
     * @dev Updates total physical reserves.
     * In production, this would be called by the PoR oracle.
     */
    function updatePhysicalReserves(uint256 _newReserves) external {
        require(
            msg.sender == proofOfReserveOracle || hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "Not authorized"
        );
        
        uint256 previousReserves = totalPhysicalReserves;
        totalPhysicalReserves = _newReserves;
        emit ReservesUpdated(previousReserves, _newReserves);
    }

    /**
     * @dev Returns the collateralization ratio.
     * Should always be >= 1.0 (100%)
     */
    function getCollateralizationRatio() external view returns (uint256) {
        if (totalSupply() == 0) return type(uint256).max;
        return (totalPhysicalReserves * (10 ** decimals()) * 10000) / totalSupply();
    }

    /**
     * @dev Pauses all token transfers.
     */
    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    /**
     * @dev Unpauses all token transfers.
     */
    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    // Override required by Solidity
    function _update(
        address from,
        address to,
        uint256 value
    ) internal override(ERC20, ERC20Pausable) {
        super._update(from, to, value);
    }
}
