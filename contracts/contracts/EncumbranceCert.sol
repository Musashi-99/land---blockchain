// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./AccessControl.sol";

/**
 * @title EncumbranceCert
 * @dev On-chain encumbrance certificate storage and verification
 * 
 * Generates certificates showing all transactions on a parcel
 * for a given time period (up to 30 years)
 */
contract EncumbranceCert is AccessControl {

    struct Certificate {
        string surveyNumber;
        bytes32 certificateHash;
        uint256 createdAt;
        uint256 fromDate;
        uint256 toDate;
        address issuedBy;
    }

    // Certificate per parcel (latest)
    mapping(string => Certificate) public latestCertificates;
    
    // Certificate history per parcel  
    mapping(string => Certificate[]) public certificateHistory;

    event CertificateGenerated(
        string indexed surveyNumber,
        bytes32 indexed certificateHash,
        uint256 timestamp
    );

    /**
     * @dev Generate an encumbrance certificate
     * @param surveyNumber The land parcel
     * @param fromDate Start date of certificate period
     * @param toDate End date of certificate period
     * @return certificateHash The hash of the certificate
     */
    function generateCertificate(
        string memory surveyNumber,
        uint256 fromDate,
        uint256 toDate
    ) 
        external 
        returns (bytes32) 
    {
        require(hasRole(OFFICER_ROLE, msg.sender) || hasRole(BANK_AGENT_ROLE, msg.sender),
            "EncumbranceCert: not authorized");

        bytes32 certificateHash = keccak256(abi.encodePacked(
            surveyNumber,
            fromDate,
            toDate,
            block.timestamp,
            msg.sender
        ));

        Certificate memory cert = Certificate({
            surveyNumber: surveyNumber,
            certificateHash: certificateHash,
            createdAt: block.timestamp,
            fromDate: fromDate,
            toDate: toDate,
            issuedBy: msg.sender
        });

        latestCertificates[surveyNumber] = cert;
        certificateHistory[surveyNumber].push(cert);

        emit CertificateGenerated(surveyNumber, certificateHash, block.timestamp);

        return certificateHash;
    }

    /**
     * @dev Verify a certificate is valid
     * @param surveyNumber The land parcel
     * @param certificateHash The hash to verify
     * @return true if valid
     */
    function verifyCertificate(
        string memory surveyNumber,
        bytes32 certificateHash
    ) 
        external 
        view 
        returns (bool) 
    {
        Certificate storage cert = latestCertificates[surveyNumber];
        return cert.certificateHash == certificateHash;
    }

    /**
     * @dev Get latest certificate for a parcel
     * @param surveyNumber The land parcel
     * @return Certificate struct
     */
    function getLatestCertificate(string memory surveyNumber)
        external
        view
        returns (Certificate memory)
    {
        return latestCertificates[surveyNumber];
    }

    /**
     * @dev Get certificate count for audit purposes
     * @param surveyNumber The land parcel
     * @return Number of certificates generated
     */
    function getCertificateCount(string memory surveyNumber)
        external
        view
        returns (uint256)
    {
        return certificateHistory[surveyNumber].length;
    }
}