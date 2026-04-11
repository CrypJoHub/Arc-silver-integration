// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title ProofOfReserve
 * @dev Oracle contract for verifying physical silver reserves.
 * 
 * This contract serves as an on-chain source of truth for the
 * physical silver backing the DominionSilver tokens.
 * 
 * Features:
 * - Third-party auditor attestations
 * - On-chain verification of reserve ratios
 * - Historical attestation records
 * - Integration with DominionSilver minting constraints
 */
contract ProofOfReserve is AccessControl {
    bytes32 public constant ORACLE_ROLE = keccak256("ORACLE_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");

    // Struct to store attestation data
    struct Attestation {
        address auditor;
        uint256 silverGrams;
        uint256 timestamp;
        bytes32 documentHash;
        string documentUrl;
        bool isValid;
    }

    // Current verified reserves (in grams)
    uint256 public verifiedReserves;
    
    // Last update timestamp
    uint256 public lastUpdated;
    
    // Attestation storage
    mapping(uint256 => Attestation) public attestations;
    uint256 public attestationCount;
    
    // Vault locations
    mapping(bytes32 => VaultLocation) public vaultLocations;
    bytes32[] public vaultIds;
    
    struct VaultLocation {
        string name;
        string city;
        string country;
        uint256 silverHeld;
        uint256 capacity;
        uint256 lastVerified;
        bool isActive;
    }
    
    // Events
    event ReservesUpdated(uint256 oldReserves, uint256 newReserves, address indexed updatedBy);
    event AttestationAdded(uint256 indexed id, address indexed auditor, uint256 silverGrams);
    event AttestationInvalidated(uint256 indexed id, string reason);
    event VaultAdded(bytes32 indexed vaultId, string name, string location);
    event VaultUpdated(bytes32 indexed vaultId, uint256 silverHeld, uint256 lastVerified);
    
    constructor(address _admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, _admin);
        _grantRole(ORACLE_ROLE, _admin);
    }
    
    /**
     * @dev Updates the verified reserves.
     * Can only be called by authorized oracles.
     */
    function updateReserves(uint256 _newReserves) external onlyRole(ORACLE_ROLE) {
        uint256 oldReserves = verifiedReserves;
        verifiedReserves = _newReserves;
        lastUpdated = block.timestamp;
        emit ReservesUpdated(oldReserves, _newReserves, msg.sender);
    }
    
    /**
     * @dev Adds a new attestation from an auditor.
     */
    function addAttestation(
        uint256 _silverGrams,
        bytes32 _documentHash,
        string calldata _documentUrl
    ) external onlyRole(AUDITOR_ROLE) {
        attestations[attestationCount] = Attestation({
            auditor: msg.sender,
            silverGrams: _silverGrams,
            timestamp: block.timestamp,
            documentHash: _documentHash,
            documentUrl: _documentUrl,
            isValid: true
        });
        
        emit AttestationAdded(attestationCount, msg.sender, _silverGrams);
        attestationCount++;
        
        // Auto-update reserves to match latest attestation
        verifiedReserves = _silverGrams;
        lastUpdated = block.timestamp;
    }
    
    /**
     * @dev Invalidates an attestation (e.g., if fraud is discovered).
     */
    function invalidateAttestation(
        uint256 _attestationId,
        string calldata _reason
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_attestationId < attestationCount, "Invalid attestation ID");
        attestations[_attestationId].isValid = false;
        emit AttestationInvalidated(_attestationId, _reason);
    }
    
    /**
     * @dev Adds a new vault location.
     */
    function addVault(
        bytes32 _vaultId,
        string calldata _name,
        string calldata _city,
        string calldata _country,
        uint256 _capacity
    ) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(!vaultLocations[_vaultId].isActive, "Vault already exists");
        
        vaultLocations[_vaultId] = VaultLocation({
            name: _name,
            city: _city,
            country: _country,
            silverHeld: 0,
            capacity: _capacity,
            lastVerified: 0,
            isActive: true
        });
        
        vaultIds.push(_vaultId);
        emit VaultAdded(_vaultId, _name, string(abi.encodePacked(_city, ", ", _country)));
    }
    
    /**
     * @dev Updates silver held at a vault.
     */
    function updateVault(
        bytes32 _vaultId,
        uint256 _silverHeld
    ) external onlyRole(ORACLE_ROLE) {
        require(vaultLocations[_vaultId].isActive, "Vault not found");
        
        vaultLocations[_vaultId].silverHeld = _silverHeld;
        vaultLocations[_vaultId].lastVerified = block.timestamp;
        
        emit VaultUpdated(_vaultId, _silverHeld, block.timestamp);
        
        // Recalculate total reserves
        _recalculateTotalReserves();
    }
    
    /**
     * @dev Recalculates total reserves from all vaults.
     */
    function _recalculateTotalReserves() internal {
        uint256 total = 0;
        for (uint256 i = 0; i < vaultIds.length; i++) {
            if (vaultLocations[vaultIds[i]].isActive) {
                total += vaultLocations[vaultIds[i]].silverHeld;
            }
        }
        
        uint256 oldReserves = verifiedReserves;
        verifiedReserves = total;
        lastUpdated = block.timestamp;
        emit ReservesUpdated(oldReserves, total, msg.sender);
    }
    
    /**
     * @dev Returns the latest valid attestation.
     */
    function getLatestAttestation() external view returns (
        address auditor,
        uint256 silverGrams,
        uint256 timestamp,
        bytes32 documentHash,
        string memory documentUrl
    ) {
        require(attestationCount > 0, "No attestations");
        
        // Find the latest valid attestation
        for (uint256 i = attestationCount; i > 0; i--) {
            Attestation storage att = attestations[i - 1];
            if (att.isValid) {
                return (
                    att.auditor,
                    att.silverGrams,
                    att.timestamp,
                    att.documentHash,
                    att.documentUrl
                );
            }
        }
        
        revert("No valid attestations");
    }
    
    /**
     * @dev Returns all vault IDs.
     */
    function getVaultIds() external view returns (bytes32[] memory) {
        return vaultIds;
    }
    
    /**
     * @dev Returns the total capacity across all vaults.
     */
    function getTotalCapacity() external view returns (uint256) {
        uint256 total = 0;
        for (uint256 i = 0; i < vaultIds.length; i++) {
            if (vaultLocations[vaultIds[i]].isActive) {
                total += vaultLocations[vaultIds[i]].capacity;
            }
        }
        return total;
    }
    
    /**
     * @dev Returns the utilization percentage (reserves / capacity).
     */
    function getUtilization() external view returns (uint256) {
        uint256 capacity = this.getTotalCapacity();
        if (capacity == 0) return 0;
        return (verifiedReserves * 10000) / capacity; // Returns basis points
    }
    
    /**
     * @dev Checks if reserves are sufficient for a given token supply.
     * Used by DominionSilver contract to validate minting.
     */
    function isReserveSufficient(uint256 _tokenSupply) external view returns (bool) {
        // Each token represents 1 gram of silver
        // Reserves should be >= token supply
        return verifiedReserves >= _tokenSupply;
    }
    
    /**
     * @dev Grants auditor role to an address.
     */
    function grantAuditorRole(address _auditor) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(AUDITOR_ROLE, _auditor);
    }
    
    /**
     * @dev Revokes auditor role from an address.
     */
    function revokeAuditorRole(address _auditor) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _revokeRole(AUDITOR_ROLE, _auditor);
    }
}
