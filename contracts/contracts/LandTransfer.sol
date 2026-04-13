// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AccessControl.sol";
import "./LandRegistry.sol";

/**
 * @title LandTransfer
 * @dev Multi-signature transfer contract for land ownership transfers
 * 
 * Flow: Seller initiates → Buyer signs → Officer approves → Auto-execute
 * Timeout: 72 hours to complete all signatures
 */
contract LandTransfer is AccessControl {
    
    LandRegistry public landRegistry;
    bool public landRegistrySet;

    struct TransferRequest {
        string surveyNumber;
        address seller;
        address buyer;
        bytes32 buyerAadhaarHash;
        uint256 sellerSignedAt;
        uint256 buyerSignedAt;
        uint256 officerApprovedAt;
        uint256 createdAt;
        uint256 expiresAt;
        bool executed;
        bool cancelled;
    }

    uint256 public constant SIGNATURE_TIMEOUT = 72 hours;
    uint256 public transferCount = 0;

    mapping(bytes32 => TransferRequest) public transferRequests;
    mapping(address => bytes32[]) public userTransfers;

    event TransferInitiated(
        bytes32 indexed transferId,
        string indexed surveyNumber,
        address indexed seller,
        address buyer,
        uint256 expiresAt
    );

    event TransferSigned(
        bytes32 indexed transferId,
        address indexed signer,
        uint256 timestamp
    );

    event TransferApproved(
        bytes32 indexed transferId,
        address indexed officer,
        uint256 timestamp
    );

    event TransferExecuted(
        bytes32 indexed transferId,
        string indexed surveyNumber,
        address indexed buyer,
        uint256 timestamp
    );

    event TransferCancelled(
        bytes32 indexed transferId,
        address indexed canceller,
        string reason
    );

    event LandRegistrySet(address indexed registryAddress);

    /**
     * @dev Initiate a transfer request
     * @param surveyNumber The land parcel to transfer
     * @param buyer The buyer address
     * @param buyerAadhaarHash Buyer's Aadhaar hash
     * @return transferId The unique transfer ID
     */
    function initiateTransfer(
        string memory surveyNumber,
        address buyer,
        bytes32 buyerAadhaarHash
    ) 
        external 
        returns (bytes32) 
    {
        bytes32 transferId = keccak256(abi.encodePacked(
            surveyNumber,
            msg.sender,
            buyer,
            block.timestamp
        ));

        require(!transferRequests[transferId].executed, "Transfer: already executed");
        require(!transferRequests[transferId].cancelled, "Transfer: was cancelled");

        transferRequests[transferId] = TransferRequest({
            surveyNumber: surveyNumber,
            seller: msg.sender,
            buyer: buyer,
            buyerAadhaarHash: buyerAadhaarHash,
            sellerSignedAt: 0,
            buyerSignedAt: 0,
            officerApprovedAt: 0,
            createdAt: block.timestamp,
            expiresAt: block.timestamp + SIGNATURE_TIMEOUT,
            executed: false,
            cancelled: false
        });

        userTransfers[msg.sender].push(transferId);
        userTransfers[buyer].push(transferId);

        emit TransferInitiated(
            transferId, 
            surveyNumber, 
            msg.sender, 
            buyer, 
            block.timestamp + SIGNATURE_TIMEOUT
        );

        return transferId;
    }

    /**
     * @dev Seller signs the transfer
     * @param transferId The transfer ID
     */
    function sellerSign(bytes32 transferId) external {
        TransferRequest storage req = transferRequests[transferId];
        
        require(req.seller == msg.sender, "Transfer: not seller");
        require(req.sellerSignedAt == 0, "Transfer: already signed by seller");
        require(!req.executed, "Transfer: already executed");
        require(!req.cancelled, "Transfer: cancelled");
        require(block.timestamp < req.expiresAt, "Transfer: expired");

        req.sellerSignedAt = block.timestamp;
        
        emit TransferSigned(transferId, msg.sender, block.timestamp);
    }

    /**
     * @dev Buyer signs the transfer
     * @param transferId The transfer ID
     */
    function buyerSign(bytes32 transferId) external {
        TransferRequest storage req = transferRequests[transferId];
        
        require(req.buyer == msg.sender, "Transfer: not buyer");
        require(req.buyerSignedAt == 0, "Transfer: already signed by buyer");
        require(req.sellerSignedAt > 0, "Transfer: seller not signed yet");
        require(!req.executed, "Transfer: already executed");
        require(!req.cancelled, "Transfer: cancelled");
        require(block.timestamp < req.expiresAt, "Transfer: expired");

        req.buyerSignedAt = block.timestamp;
        
        emit TransferSigned(transferId, msg.sender, block.timestamp);
    }

    /**
     * @dev Officer approves the transfer
     * @param transferId The transfer ID
     */
    function officerApprove(bytes32 transferId) external onlyRole(OFFICER_ROLE) {
        TransferRequest storage req = transferRequests[transferId];
        
        require(req.sellerSignedAt > 0, "Transfer: seller not signed");
        require(req.buyerSignedAt > 0, "Transfer: buyer not signed");
        require(req.officerApprovedAt == 0, "Transfer: already approved");
        require(!req.executed, "Transfer: already executed");
        require(!req.cancelled, "Transfer: cancelled");
        require(block.timestamp < req.expiresAt, "Transfer: expired");

        req.officerApprovedAt = block.timestamp;
        
        emit TransferApproved(transferId, msg.sender, block.timestamp);
    }

    /**
     * @dev Execute the transfer (can be called by anyone after all signatures)
     * @param transferId The transfer ID
     */
    function executeTransfer(bytes32 transferId) external nonReentrant {
        TransferRequest storage req = transferRequests[transferId];
        
        require(req.officerApprovedAt > 0, "Transfer: not fully approved");
        require(!req.executed, "Transfer: already executed");
        require(!req.cancelled, "Transfer: cancelled");
        
        // Check timeout - auto-cancel if expired
        if (block.timestamp >= req.expiresAt) {
            req.cancelled = true;
            emit TransferCancelled(transferId, msg.sender, "expired");
            return;
        }

        // Execute on-chain transfer if LandRegistry is set
        if (landRegistrySet && address(landRegistry) != address(0)) {
            try landRegistry.transferOwnership(
                req.surveyNumber,
                req.buyer,
                req.buyerAadhaarHash,
                0
            ) {
                // Success - ownership updated on chain
            } catch {
                // If blockchain execution fails, still mark as executed in transfer contract
                // The backend will handle retry
            }
        }

        req.executed = true;
        
        emit TransferExecuted(
            transferId, 
            req.surveyNumber, 
            req.buyer, 
            block.timestamp
        );
    }

    /**
     * @dev Cancel a transfer
     * @param transferId The transfer ID
     * @param reason Reason for cancellation
     */
    function cancelTransfer(bytes32 transferId, string memory reason) external {
        TransferRequest storage req = transferRequests[transferId];
        
        require(req.seller == msg.sender || req.buyer == msg.sender 
            || hasRole(DEFAULT_ADMIN_ROLE, msg.sender), 
            "Transfer: not authorized");
        require(!req.executed, "Transfer: already executed");
        require(!req.cancelled, "Transfer: already cancelled");

        req.cancelled = true;
        
        emit TransferCancelled(transferId, msg.sender, reason);
    }

    /**
     * @dev Set the LandRegistry contract address
     * @param _registry The LandRegistry contract address
     */
    function setLandRegistry(address _registry) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_registry != address(0), "LandTransfer: invalid registry address");
        landRegistry = LandRegistry(_registry);
        landRegistrySet = true;
        emit LandRegistrySet(_registry);
    }

    /**
     * @dev Get transfer request details
     * @param transferId The transfer ID
     * @return TransferRequest struct
     */
    function getTransferRequest(bytes32 transferId) 
        external 
        view 
        returns (TransferRequest memory) 
    {
        return transferRequests[transferId];
    }

    /**
     * @dev Check if transfer is complete (all 3 signatures)
     * @param transferId The transfer ID
     * @return true if complete
     */
    function isTransferComplete(bytes32 transferId) external view returns (bool) {
        TransferRequest storage req = transferRequests[transferId];
        return req.sellerSignedAt > 0 && 
               req.buyerSignedAt > 0 && 
               req.officerApprovedAt > 0 &&
               !req.cancelled;
    }
}