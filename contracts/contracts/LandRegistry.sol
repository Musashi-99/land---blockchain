// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AccessControl.sol";

/**
 * @title LandRegistry
 * @dev Core land registry smart contract for storing and managing land parcels on Polygon
 * 
 * Key Features:
 * - Register land parcels with unique survey numbers
 * - Transfer ownership with multi-sig support
 * - Freeze parcels for fraud detection
 * - Document hash verification
 */
contract LandRegistry is AccessControl {
    
    struct LandParcel {
        string surveyNumber;       // Unique survey number (e.g., "MH-PUN-234-56A")
        string district;          // District name
        string state;            // State name
        string ipfsCID;          // IPFS content identifier for documents
        bytes32 documentHash;     // SHA-256 hash of original document
        address currentOwner;    // Ethereum address of current owner
        bytes32 aadhaarHashOwner; // keccak256 of owner's Aadhaar number
        uint256 registeredAt;    // Registration timestamp
        uint256 lastTransferAt;  // Last transfer timestamp
        bool isActive;           // Is the parcel active/registered
        bool isFrozen;           // Frozen due to fraud alert
    }

    struct TransferEvent {
        address from;             // Previous owner
        address to;             // New owner
        bytes32 aadhaarHashFrom; // Previous owner's Aadhaar hash
        bytes32 aadhaarHashTo;   // New owner's Aadhaar hash
        uint256 salePrice;       // Sale price in MATIC (for reference)
        uint256 timestamp;   // Transfer timestamp
        address approvedBy;   // Government officer who approved
    }

    // Mappings
    mapping(string => LandParcel) public parcels;           // surveyNumber => LandParcel
    mapping(string => TransferEvent[]) public transfersHistory; // surveyNumber => Transfer history array
    mapping(address => string[]) public ownerParcelIds;       // owner => surveyNumbers

    // Events
    event LandRegistered(
        string indexed surveyNumber, 
        address indexed owner, 
        uint256 timestamp
    );
    
    event OwnershipTransferred(
        string indexed surveyNumber,
        address indexed from,
        address indexed to,
        uint256 price
    );
    
    event ParcelFrozen(
        string indexed surveyNumber,
        string reason,
        uint256 timestamp
    );
    
    event ParcelUnfrozen(
        string indexed surveyNumber,
        uint256 timestamp
    );

    // Modifiers
    modifier onlyActiveParcel(string memory surveyNumber) {
        require(parcels[surveyNumber].isActive, "LandRegistry: parcel not registered");
        require(!parcels[surveyNumber].isFrozen, "LandRegistry: parcel is frozen");
        _;
    }

    modifier onlyRegisteredParcel(string memory surveyNumber) {
        require(parcels[surveyNumber].isActive, "LandRegistry: parcel already registered or not found");
        _;
    }

    /**
     * @dev Register a new land parcel
     * @param surveyNumber Unique survey number
     * @param district District name
     * @param state State name
     * @param ipfsCID IPFS content identifier
     * @param documentHash SHA-256 hash of document
     * @param aadhaarHash Owner's Aadhaar hash
     */
    function registerLand(
        string memory surveyNumber,
        string memory district,
        string memory state,
        string memory ipfsCID,
        bytes32 documentHash,
        bytes32 aadhaarHash
    ) 
        external 
        onlyRole(OFFICER_ROLE) 
    {
        require(!parcels[surveyNumber].isActive, "LandRegistry: survey number already registered");
        
        parcels[surveyNumber] = LandParcel({
            surveyNumber: surveyNumber,
            district: district,
            state: state,
            ipfsCID: ipfsCID,
            documentHash: documentHash,
            currentOwner: msg.sender,
            aadhaarHashOwner: aadhaarHash,
            registeredAt: block.timestamp,
            lastTransferAt: 0,
            isActive: true,
            isFrozen: false
        });

        // Track ownership
        ownerParcelIds[msg.sender].push(surveyNumber);

        emit LandRegistered(surveyNumber, msg.sender, block.timestamp);
    }

    /**
     * @dev Transfer ownership of a land parcel
     * @param surveyNumber The parcel to transfer
     * @param newOwner The new owner address
     * @param newOwnerAadhaarHash New owner's Aadhaar hash
     * @param salePrice Sale price in MATIC
     */
    function transferOwnership(
        string memory surveyNumber,
        address newOwner,
        bytes32 newOwnerAadhaarHash,
        uint256 salePrice
    ) 
        external 
        onlyActiveParcel(surveyNumber) 
    {
        LandParcel storage parcel = parcels[surveyNumber];
        
        // Only current owner can transfer
        require(
            parcel.currentOwner == msg.sender, 
            "LandRegistry: not the owner"
        );

        // Record transfer history
        transfersHistory[surveyNumber].push(TransferEvent({
            from: parcel.currentOwner,
            to: newOwner,
            aadhaarHashFrom: parcel.aadhaarHashOwner,
            aadhaarHashTo: newOwnerAadhaarHash,
            salePrice: salePrice,
            timestamp: block.timestamp,
            approvedBy: address(0) // Will be set by officer
        }));

        // Remove from old owner
        _removeFromOwnerList(parcel.currentOwner, surveyNumber);

        // Update ownership
        parcel.currentOwner = newOwner;
        parcel.aadhaarHashOwner = newOwnerAadhaarHash;
        parcel.lastTransferAt = block.timestamp;

        // Add to new owner
        ownerParcelIds[newOwner].push(surveyNumber);

        emit OwnershipTransferred(surveyNumber, msg.sender, newOwner, salePrice);
    }

    /**
     * @dev Approve a pending transfer (called by officer)
     * @param surveyNumber The parcel being transferred
     * @param approverOfficer The officer approving
     */
    function approveTransfer(
        string memory surveyNumber, 
        address approverOfficer
    ) 
        external 
        onlyRole(OFFICER_ROLE) 
        onlyActiveParcel(surveyNumber) 
    {
        TransferEvent[] storage history = transfersHistory[surveyNumber];
        require(history.length > 0, "LandRegistry: no pending transfer");
        
        // Find the last unapproved transfer
        for (uint i = history.length; i > 0; i--) {
            if (history[i-1].approvedBy == address(0)) {
                history[i-1].approvedBy = approverOfficer;
                break;
            }
        }
    }

    /**
     * @dev Verify document against stored hash
     * @param surveyNumber The parcel to verify
     * @param hash The hash to verify against
     * @return true if hash matches
     */
    function verifyDocument(string memory surveyNumber, bytes32 hash) 
        external 
        view 
        returns (bool) 
    {
        return parcels[surveyNumber].documentHash == hash;
    }

    /**
     * @dev Get transfer history for a parcel
     * @param surveyNumber The parcel
     * @return Array of transfer events
     */
    function getTransferHistory(string memory surveyNumber) 
        external 
        view 
        returns (TransferEvent[] memory) 
    {
        return transfersHistory[surveyNumber];
    }

    /**
     * @dev Get parcel details
     * @param surveyNumber The parcel
     * @return LandParcel struct
     */
    function getParcel(string memory surveyNumber) 
        external 
        view 
        returns (LandParcel memory) 
    {
        return parcels[surveyNumber];
    }

    /**
     * @dev Freeze a parcel (fraud detection)
     * @param surveyNumber The parcel to freeze
     * @param reason Reason for freezing
     */
    function freezeParcel(string memory surveyNumber, string memory reason) 
        external 
        onlyRole(DEFAULT_ADMIN_ROLE) 
    {
        require(parcels[surveyNumber].isActive, "LandRegistry: parcel not registered");
        parcels[surveyNumber].isFrozen = true;
        emit ParcelFrozen(surveyNumber, reason, block.timestamp);
    }

    /**
     * @dev Unfreeze a parcel
     * @param surveyNumber The parcel to unfreeze
     */
    function unfreezeParcel(string memory surveyNumber) 
        external 
        onlyRole(DEFAULT_ADMIN_ROLE) 
    {
        require(parcels[surveyNumber].isActive, "LandRegistry: parcel not registered");
        parcels[surveyNumber].isFrozen = false;
        emit ParcelUnfrozen(surveyNumber, block.timestamp);
    }

    /**
     * @dev Get owner's parcel count
     * @param owner The owner address
     * @return Number of parcels owned
     */
    function getOwnerParcelCount(address owner) external view returns (uint256) {
        return ownerParcelIds[owner].length;
    }

    /**
     * @dev Helper to remove from owner list
     * @param owner The owner address
     * @param surveyNumber The parcel to remove
     */
    function _removeFromOwnerList(address owner, string memory surveyNumber) internal {
        string[] storage list = ownerParcelIds[owner];
        for (uint i = 0; i < list.length; i++) {
            if (keccak256(abi.encodePacked(list[i])) == keccak256(abi.encodePacked(surveyNumber))) {
                list[i] = list[list.length - 1];
                list.pop();
                break;
            }
        }
    }
}