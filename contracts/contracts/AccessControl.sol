// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title AccessControl
 * @dev Role-based access control for the Land Registry system
 * 
 * Roles:
 * - DEFAULT_ADMIN: Can grant/revoke roles, can pause system
 * - OFFICER: Can register land, approve transfers, freeze parcels  
 * - OWNER: Land owner (assigned per parcel, not a role)
 * - VERIFIER: Can verify documents (read-only)
 * - BANK_AGENT: Read-only access for bank verification
 */
contract AccessControl is AccessControl, Ownable, ReentrancyGuard {
    
    bytes32 public constant OFFICER_ROLE = keccak256("OFFICER_ROLE");
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");
    bytes32 public constant BANK_AGENT_ROLE = keccak256("BANK_AGENT_ROLE");

    bool public paused = false;

    event Paused(address account);
    event Unpaused(address account);
    event RoleGranted(bytes32 indexed role, address indexed account, address indexed grantor);
    event RoleRevoked(bytes32 indexed role, address indexed account);

    modifier whenNotPaused() {
        require(!paused, "AccessControl: system is paused");
        _;
    }

    modifier whenPaused() {
        require(paused, "AccessControl: system is not paused");
        _;
    }

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /**
     * @dev Grant a role to an account
     * @param role The role to grant
     * @param account The account to grant the role to
     */
    function grantRole(bytes32 role, address account) public override onlyRole(DEFAULT_ADMIN_ROLE) {
        super.grantRole(role, account);
        emit RoleGranted(role, account, msg.sender);
    }

    /**
     * @dev Revoke a role from an account
     * @param role The role to revoke
     * @param account The account to revoke the role from
     */
    function revokeRole(bytes32 role, address account) public override onlyRole(DEFAULT_ADMIN_ROLE) {
        super.revokeRole(role, account);
        emit RoleRevoked(role, account);
    }

    /**
     * @dev Grant OFFICER role - used by admin to create officer accounts
     * @param officer The officer address to grant
     */
    function grantOfficer(address officer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        grantRole(OFFICER_ROLE, officer);
    }

    /**
     * @dev Grant BANK_AGENT role - used by admin for bank API access
     * @param bankAgent The bank agent address to grant
     */
    function grantBankAgent(address bankAgent) external onlyRole(DEFAULT_ADMIN_ROLE) {
        grantRole(BANK_AGENT_ROLE, bankAgent);
    }

    /**
     * @dev Check if account has OFFICER role
     * @param account The account to check
     * @return true if account has OFFICER role
     */
    function isOfficer(address account) public view returns (bool) {
        return hasRole(OFFICER_ROLE, account);
    }

    /**
     * @dev Check if account has BANK_AGENT role
     * @param account The account to check
     * @return true if account has BANK_AGENT role
     */
    function isBankAgent(address account) public view returns (bool) {
        return hasRole(BANK_AGENT_ROLE, account);
    }

    /**
     * @dev Check if account has VERIFIER role
     * @param account The account to check
     * @return true if account has VERIFIER role
     */
    function isVerifier(address account) public view returns (bool) {
        return hasRole(VERIFIER_ROLE, account);
    }

    /**
     * @dev Pause the system - emergency only
     */
    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) whenNotPaused {
        paused = true;
        emit Paused(msg.sender);
    }

    /**
     * @dev Unpause the system
     */
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) whenPaused {
        paused = false;
        emit Unpaused(msg.sender);
    }

    /**
     * @dev Get role admin (for UI display)
     * @param role The role to check
     * @return The role admin
     */
    function getRoleAdmin(bytes32 role) public view override returns (bytes32) {
        return super.getRoleAdmin(role);
    }
}