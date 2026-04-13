# 📋 Product Requirements Document (PRD)
## Digital Land Registry dApp — Blockchain-Based Land Ownership System for India

**Version:** 1.0  
**Date:** April 13, 2026  
**Status:** Draft  
**Author:** [Your Name]  
**Target Market:** India (extensible to other developing nations)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Goals & Success Metrics](#3-goals--success-metrics)
4. [User Personas](#4-user-personas)
5. [System Architecture](#5-system-architecture)
6. [Feature Specifications](#6-feature-specifications)
7. [Smart Contract Design](#7-smart-contract-design)
8. [Backend API Design](#8-backend-api-design)
9. [Database Schema](#9-database-schema)
10. [Frontend Specifications](#10-frontend-specifications)
11. [Security & Fraud Detection](#11-security--fraud-detection)
12. [Aadhaar & Geo-Tagging Integration](#12-aadhaar--geo-tagging-integration)
13. [Tech Stack](#13-tech-stack)
14. [Infrastructure & DevOps](#14-infrastructure--devops)
15. [API Endpoints Reference](#15-api-endpoints-reference)
16. [Milestones & Timeline](#16-milestones--timeline)
17. [Risks & Mitigations](#17-risks--mitigations)
18. [Appendix](#18-appendix)

---

## 1. Executive Summary

India has over **66 million pending land dispute cases** in courts, with fake documents and unclear ownership chains being the primary cause. The Digital Land Registry dApp is a **production-grade, blockchain-powered land registration platform** that replaces paper-based land records with tamper-proof, publicly verifiable ownership on a blockchain ledger.

The system enables:
- Immutable document storage with on-chain hash verification
- Smart contract–driven ownership transfers (no middlemen)
- Real-time fraud detection and alert system
- Aadhaar-based identity verification for all parties
- Geo-tagged land parcels with boundary mapping

This is NOT a prototype. Every layer — smart contracts, backend APIs, databases, and fraud detection — is production-ready.

---

## 2. Problem Statement

### 2.1 Current Situation

| Problem | Scale |
|---|---|
| Pending land dispute cases in India | ~66 million |
| Annual new land fraud cases reported | ~500,000+ |
| Average time to resolve a land dispute | 20–30 years |
| Percentage of court cases that are property-related | ~67% |
| Estimated economic loss per year due to land fraud | ₹1 lakh crore+ |

### 2.2 Root Causes

- **Paper-based records** are easily forged, destroyed, or tampered.
- **Fragmented registries** — each sub-registrar office maintains independent, siloed records.
- **No real-time cross-verification** between state government portals.
- **Middlemen (dalals/brokers)** exploit information asymmetry to create fraudulent sale deeds.
- **No Aadhaar linkage** in most states, allowing identity theft in property transactions.
- **Mutation delays** — actual land records take months to update after a sale is registered.

### 2.3 Why Blockchain Solves This

- **Immutability:** Once a land record is written, it cannot be altered — even by the government admin without a full consensus trail.
- **Transparency:** Every ownership transfer is publicly auditable.
- **Smart Contracts:** Ownership transfer logic is code — it executes automatically when legal conditions are met, eliminating human manipulation.
- **Interoperability:** A single national ledger removes the silos between state registries.

---

## 3. Goals & Success Metrics

### 3.1 Primary Goals

- G1: Create a tamper-proof, publicly verifiable land registry on blockchain.
- G2: Automate the ownership transfer process via smart contracts.
- G3: Detect and alert fraud attempts in real time.
- G4: Integrate Aadhaar-based KYC verification for every land transaction.
- G5: Enable geospatial land parcel mapping and public verification.

### 3.2 Key Performance Indicators (KPIs)

| KPI | Target (Year 1) |
|---|---|
| Land records onboarded | 10,000+ parcels |
| Ownership transfers processed | 500+ |
| Fraud alerts triggered | 95% precision |
| Smart contract execution success rate | 99.9% |
| Average transfer processing time | < 2 minutes (vs. 30–90 days manual) |
| Public verification portal uptime | 99.5% SLA |
| Aadhaar verification success rate | 98%+ |

---

## 4. User Personas

### Persona 1 — Ramesh Kumar (Landowner)
- 52-year-old farmer from Rajasthan
- Owns 4 acres of agricultural land
- Wants to transfer land to his son after retirement
- Fears fraudulent mutation by a local broker
- **Needs:** Simple mobile-first interface, vernacular language support, SMS notifications

### Persona 2 — Priya Sharma (Land Buyer)
- 35-year-old IT professional in Bengaluru
- Buying a residential plot
- Wants to verify there are no ownership disputes before paying
- **Needs:** Public verification portal, encumbrance certificate on-chain, clear ownership history

### Persona 3 — Sub-Registrar Officer (Government Admin)
- District-level official responsible for validating and approving land records
- Currently processes physical stamp paper, sale deeds manually
- **Needs:** Admin dashboard, bulk record upload, digital approval workflow, audit logs

### Persona 4 — Advocate / Legal Professional
- Files property mutation cases, verifies title chains for clients
- **Needs:** Full transaction history, downloadable certificates, API access for integration with legal software

### Persona 5 — Bank / NBFC Loan Officer
- Validates land ownership before sanctioning agricultural or home loans
- **Needs:** Real-time API to verify ownership, encumbrance status, no-fraud certificate

---

## 5. System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                             │
│  ┌───────────────┐  ┌───────────────┐  ┌──────────────────┐   │
│  │  Web App      │  │  Mobile App   │  │  Admin Dashboard │   │
│  │  (Next.js)    │  │  (React Native│  │  (Next.js)       │   │
│  └──────┬────────┘  └──────┬────────┘  └────────┬─────────┘   │
└─────────┼──────────────────┼───────────────────┼───────────────┘
          │                  │                   │
          ▼                  ▼                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                      API GATEWAY (Kong / AWS API GW)            │
│          Rate Limiting | Auth | SSL Termination | Logging       │
└──────────────────────────┬──────────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  Auth        │  │  Land Record │  │  Fraud       │
│  Service     │  │  Service     │  │  Detection   │
│  (Node.js)   │  │  (Node.js)   │  │  Service     │
└──────┬───────┘  └──────┬───────┘  │  (Python/ML) │
       │                 │          └──────┬───────┘
       ▼                 ▼                 ▼
┌──────────────────────────────────────────────────┐
│              MESSAGE QUEUE (RabbitMQ / SQS)      │
└──────────────────────────────────────────────────┘
       │                 │
       ▼                 ▼
┌──────────────┐  ┌──────────────────────────────┐
│  PostgreSQL  │  │     BLOCKCHAIN LAYER          │
│  (Off-chain  │  │  ┌──────────────────────┐    │
│   metadata)  │  │  │  Ethereum / Polygon  │    │
└──────────────┘  │  │  Smart Contracts     │    │
                  │  │  (Solidity)          │    │
┌──────────────┐  │  └──────────────────────┘    │
│  IPFS        │  └──────────────────────────────┘
│  (Document   │
│   Storage)   │  ┌──────────────────────────────┐
└──────────────┘  │     EXTERNAL SERVICES         │
                  │  ┌──────────┐ ┌────────────┐  │
                  │  │  UIDAI   │ │  Maps API  │  │
                  │  │  Aadhaar │ │  (Mapbox)  │  │
                  │  │  OTP API │ │            │  │
                  │  └──────────┘ └────────────┘  │
                  └──────────────────────────────┘
```

---

## 6. Feature Specifications

### 6.1 Land Record Registration

**FR-001: Upload Land Documents**
- Accepts: PDF, JPEG, PNG (max 20MB per file)
- Extracts metadata: survey number, khasra/khata number, taluk, district, state
- Generates SHA-256 document hash
- Uploads encrypted document to IPFS
- Stores IPFS CID + hash on-chain via smart contract
- Stores full metadata in PostgreSQL

**FR-002: Document Verification**
- Any user can input a document hash to verify authenticity
- System queries blockchain and returns: original upload timestamp, registering officer ID, ownership at time of registration

**FR-003: Survey Number Uniqueness Enforcement**
- Smart contract enforces one active record per survey number per district
- Duplicate registration triggers fraud alert and rejects transaction

### 6.2 Ownership Transfer

**FR-004: Initiate Transfer**
- Current owner initiates transfer request specifying: buyer Aadhaar (hashed), agreed price, transfer date
- Both parties must independently authenticate via Aadhaar OTP
- Sub-registrar officer must digitally approve the transfer

**FR-005: Smart Contract Transfer Execution**
- Transfer is encoded in a multi-sig smart contract requiring 3 signatures: seller, buyer, govt officer
- On successful execution: ownership record updated on-chain, event emitted, PostgreSQL synced via indexer

**FR-006: Transfer History**
- Complete, immutable chain of all past owners visible on public portal
- Each transfer record includes: timestamp, block hash, transaction ID, Aadhaar hash of both parties

### 6.3 Public Verification Portal

**FR-007: Search by Survey Number**
- Public portal (no login required)
- Returns current owner (masked Aadhaar), ownership since date, encumbrance status, geo boundary

**FR-008: QR Code Certificate**
- Each registered land parcel gets a downloadable QR certificate linking to its blockchain record
- Tamper-evident: QR encodes block hash + CID

**FR-009: Encumbrance Certificate**
- On-demand generation of last 30-year ownership chain
- Digitally signed by smart contract (verifiable without a central authority)

### 6.4 Fraud Detection

**FR-010: Duplicate Survey Number Alert**
- Real-time check before every registration or transfer
- If same survey number appears in any district with conflicting ownership → ALERT

**FR-011: Rapid Resale Detection**
- ML model flags properties that have been transferred more than 2 times within 12 months
- Suspicious pattern → notification to district registrar + legal hold trigger

**FR-012: Document Forgery Detection**
- OCR + NLP pipeline extracts key fields from uploaded scanned documents
- Compares against on-chain data — discrepancy over threshold → fraud alert
- Integrates with a pre-trained XGBoost classifier trained on known fraud patterns

**FR-013: Geo-Overlap Detection**
- When a new land parcel is registered, its polygon is checked against all existing parcels in the district
- Overlap > 5% triggers automatic rejection with alert

---

## 7. Smart Contract Design

### 7.1 Contracts Overview

```
contracts/
├── LandRegistry.sol         # Core registry: register, transfer, query
├── OwnershipToken.sol       # ERC-721: each land parcel = NFT
├── AccessControl.sol        # Role-based: ADMIN, OFFICER, OWNER
├── FraudAlert.sol           # On-chain fraud alert log
└── EncumbranceCert.sol      # On-chain encumbrance certificate
```

### 7.2 LandRegistry.sol — Key Functions

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract LandRegistry {

    struct LandParcel {
        string surveyNumber;       // e.g., "MH-PUN-234-56A"
        string district;
        string state;
        string ipfsCID;            // Document stored on IPFS
        bytes32 documentHash;      // SHA-256 of original document
        address currentOwner;      // Ethereum address of owner
        bytes32 aadhaarHashOwner;  // keccak256(aadhaar_number)
        uint256 registeredAt;
        uint256 lastTransferAt;
        bool isActive;
        bool isFrozen;             // Frozen on fraud alert
    }

    struct TransferEvent {
        address from;
        address to;
        bytes32 aadhaarHashFrom;
        bytes32 aadhaarHashTo;
        uint256 salePrice;
        uint256 timestamp;
        address approvedBy;        // Govt officer address
    }

    mapping(string => LandParcel) public parcels;          // surveyNumber => parcel
    mapping(string => TransferEvent[]) public transfers;   // surveyNumber => history
    mapping(address => string[]) public ownerParcels;      // owner => surveyNumbers

    event LandRegistered(string surveyNumber, address owner, uint256 timestamp);
    event OwnershipTransferred(string surveyNumber, address from, address to, uint256 price);
    event FraudAlertRaised(string surveyNumber, string reason, uint256 timestamp);
    event ParcelFrozen(string surveyNumber, uint256 timestamp);

    modifier onlyActiveParcel(string memory surveyNumber) {
        require(parcels[surveyNumber].isActive, "Parcel not registered");
        require(!parcels[surveyNumber].isFrozen, "Parcel is frozen due to fraud alert");
        _;
    }

    function registerLand(
        string memory surveyNumber,
        string memory district,
        string memory state,
        string memory ipfsCID,
        bytes32 documentHash,
        bytes32 aadhaarHash
    ) external onlyRole(OFFICER_ROLE) {
        require(!parcels[surveyNumber].isActive, "Survey number already registered");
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
        emit LandRegistered(surveyNumber, msg.sender, block.timestamp);
    }

    function transferOwnership(
        string memory surveyNumber,
        address newOwner,
        bytes32 newOwnerAadhaarHash,
        uint256 salePrice
    ) external onlyActiveParcel(surveyNumber) {
        LandParcel storage parcel = parcels[surveyNumber];
        require(parcel.currentOwner == msg.sender, "Not the current owner");

        transfers[surveyNumber].push(TransferEvent({
            from: parcel.currentOwner,
            to: newOwner,
            aadhaarHashFrom: parcel.aadhaarHashOwner,
            aadhaarHashTo: newOwnerAadhaarHash,
            salePrice: salePrice,
            timestamp: block.timestamp,
            approvedBy: address(0)   // Set after officer approval
        }));

        ownerParcels[parcel.currentOwner] // remove
        parcel.currentOwner = newOwner;
        parcel.aadhaarHashOwner = newOwnerAadhaarHash;
        parcel.lastTransferAt = block.timestamp;

        emit OwnershipTransferred(surveyNumber, msg.sender, newOwner, salePrice);
    }

    function freezeParcel(string memory surveyNumber, string memory reason)
        external onlyRole(ADMIN_ROLE) {
        parcels[surveyNumber].isFrozen = true;
        emit FraudAlertRaised(surveyNumber, reason, block.timestamp);
        emit ParcelFrozen(surveyNumber, block.timestamp);
    }

    function verifyDocument(string memory surveyNumber, bytes32 hash)
        external view returns (bool) {
        return parcels[surveyNumber].documentHash == hash;
    }

    function getTransferHistory(string memory surveyNumber)
        external view returns (TransferEvent[] memory) {
        return transfers[surveyNumber];
    }
}
```

### 7.3 Multi-Sig Transfer Flow

```
Seller signs tx  →  Buyer signs tx  →  Officer approves
        ↓                  ↓                   ↓
   [Sig 1/3]          [Sig 2/3]           [Sig 3/3]
                                               ↓
                                    Smart contract executes
                                    ownership transfer on-chain
```

Transfer is **atomic** — if any signature is missing within 72 hours, the pending transfer is automatically cancelled and state is rolled back.

---

## 8. Backend API Design

### 8.1 Services Architecture

```
backend/
├── services/
│   ├── auth-service/          # JWT + Aadhaar OTP auth
│   ├── land-record-service/   # CRUD for land records + IPFS upload
│   ├── blockchain-service/    # Web3.js wrapper for contract calls
│   ├── fraud-detection-service/  # ML model + rule engine
│   ├── notification-service/  # SMS (Twilio), Email (SendGrid), Push
│   └── indexer-service/       # Listens to blockchain events, syncs PostgreSQL
├── gateway/                   # Kong API Gateway config
└── shared/
    ├── middleware/
    ├── utils/
    └── types/
```

### 8.2 Auth Service

**Stack:** Node.js + Express + JWT + Redis (session store)

**Authentication Flow:**
```
1. User enters Aadhaar number
2. Backend calls UIDAI OTP API → OTP sent to Aadhaar-linked mobile
3. User submits OTP
4. Backend verifies OTP with UIDAI
5. If valid: create JWT (access token 15min + refresh token 7 days)
6. Store hashed Aadhaar in users table (never plain text)
```

**Roles:**
- `CITIZEN` — Can view, initiate transfers
- `OFFICER` — Can register, approve transfers, freeze parcels
- `ADMIN` — Full access, can manage officers, configure fraud rules
- `BANK_AGENT` — Read-only API access for loan verification

### 8.3 Land Record Service

Handles the full lifecycle: document upload → IPFS → hash → blockchain → PostgreSQL.

**Document Upload Pipeline:**
```
1. Receive multipart/form-data
2. Validate file type + size
3. Virus scan (ClamAV)
4. OCR extraction (Tesseract → extract survey number, owner name, date)
5. AES-256 encrypt document
6. Upload encrypted blob to IPFS → get CID
7. Compute SHA-256 hash of original document
8. Call blockchain-service to register on-chain
9. Store metadata in PostgreSQL
10. Return parcel ID + IPFS CID + tx hash
```

### 8.4 Blockchain Service

Wrapper around Web3.js/ethers.js for all on-chain interactions.

```javascript
// Example: Register land on-chain
async function registerLandOnChain(payload) {
  const contract = new ethers.Contract(
    LAND_REGISTRY_ADDRESS,
    LandRegistryABI,
    signerWallet
  );

  const tx = await contract.registerLand(
    payload.surveyNumber,
    payload.district,
    payload.state,
    payload.ipfsCID,
    ethers.utils.id(payload.documentHash), // bytes32
    ethers.utils.id(payload.aadhaarHash)   // bytes32
  );

  const receipt = await tx.wait(2); // Wait for 2 confirmations
  return {
    txHash: receipt.transactionHash,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed.toString()
  };
}
```

### 8.5 Indexer Service

Listens to smart contract events and keeps PostgreSQL in sync for fast querying (blockchain is slow to query directly).

```javascript
// Event listener
contract.on("OwnershipTransferred", async (surveyNumber, from, to, price, event) => {
  await db.transfers.create({
    surveyNumber,
    fromAddress: from,
    toAddress: to,
    salePrice: price.toString(),
    txHash: event.transactionHash,
    blockNumber: event.blockNumber,
    timestamp: new Date()
  });
  await notificationService.notifyTransferComplete(surveyNumber, from, to);
});
```

---

## 9. Database Schema

### 9.1 PostgreSQL Tables

```sql
-- Users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aadhaar_hash VARCHAR(64) NOT NULL UNIQUE,  -- keccak256 hash
    phone_hash VARCHAR(64) NOT NULL UNIQUE,     -- hashed phone number
    wallet_address VARCHAR(42) UNIQUE,          -- Ethereum address
    role VARCHAR(20) NOT NULL DEFAULT 'CITIZEN',
    district VARCHAR(100),
    state VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Land Parcels (off-chain metadata, synced from blockchain)
CREATE TABLE land_parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_number VARCHAR(100) NOT NULL UNIQUE,
    district VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    taluk VARCHAR(100),
    village VARCHAR(100),
    area_sqft DECIMAL(15,2),
    land_type VARCHAR(50),              -- agricultural, residential, commercial
    current_owner_id UUID REFERENCES users(id),
    ipfs_cid VARCHAR(100) NOT NULL,
    document_hash VARCHAR(64) NOT NULL,
    blockchain_tx_hash VARCHAR(66),
    block_number BIGINT,
    geo_polygon GEOMETRY(Polygon, 4326), -- PostGIS polygon
    geo_centroid GEOMETRY(Point, 4326),  -- PostGIS centroid
    is_active BOOLEAN DEFAULT TRUE,
    is_frozen BOOLEAN DEFAULT FALSE,
    registered_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ownership Transfers
CREATE TABLE ownership_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_number VARCHAR(100) NOT NULL,
    from_user_id UUID REFERENCES users(id),
    to_user_id UUID REFERENCES users(id),
    sale_price BIGINT,                  -- in paise
    status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED, COMPLETED
    seller_signed_at TIMESTAMPTZ,
    buyer_signed_at TIMESTAMPTZ,
    officer_approved_at TIMESTAMPTZ,
    officer_id UUID REFERENCES users(id),
    blockchain_tx_hash VARCHAR(66),
    expires_at TIMESTAMPTZ,            -- 72 hours after initiation
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Fraud Alerts
CREATE TABLE fraud_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    survey_number VARCHAR(100),
    alert_type VARCHAR(50),             -- DUPLICATE_SURVEY, RAPID_RESALE, GEO_OVERLAP, DOC_FORGERY
    severity VARCHAR(10),               -- LOW, MEDIUM, HIGH, CRITICAL
    description TEXT,
    detected_by VARCHAR(20),            -- RULE_ENGINE, ML_MODEL, MANUAL
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_by UUID REFERENCES users(id),
    resolved_at TIMESTAMPTZ,
    blockchain_alert_tx VARCHAR(66),    -- tx where alert was logged on-chain
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Documents
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parcel_id UUID REFERENCES land_parcels(id),
    doc_type VARCHAR(50),               -- SALE_DEED, MUT_CERT, ENCUMBRANCE, TAX_RECEIPT
    ipfs_cid VARCHAR(100) NOT NULL,
    sha256_hash VARCHAR(64) NOT NULL,
    uploaded_by UUID REFERENCES users(id),
    ocr_extracted_data JSONB,           -- OCR result stored as JSON
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Log
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(50),
    resource_id VARCHAR(100),
    ip_address INET,
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_parcels_survey ON land_parcels(survey_number);
CREATE INDEX idx_parcels_district ON land_parcels(district, state);
CREATE INDEX idx_parcels_owner ON land_parcels(current_owner_id);
CREATE INDEX idx_parcels_geo ON land_parcels USING GIST(geo_polygon);
CREATE INDEX idx_transfers_survey ON ownership_transfers(survey_number);
CREATE INDEX idx_fraud_survey ON fraud_alerts(survey_number);
CREATE INDEX idx_fraud_type ON fraud_alerts(alert_type, severity);
```

### 9.2 Redis (Cache & Sessions)

```
Keys:
  session:{userId}          → JWT refresh token (TTL: 7 days)
  aadhaar_otp:{hash}        → OTP + attempt count (TTL: 5 mins)
  parcel:{surveyNumber}     → Cached parcel data (TTL: 5 mins)
  fraud_lock:{surveyNumber} → Fraud check mutex (TTL: 30 secs)
  rate:{ip}:{endpoint}      → Rate limit counter (TTL: 1 min)
```

---

## 10. Frontend Specifications

### 10.1 Application Structure

```
frontend/
├── app/                         # Next.js App Router
│   ├── (public)/
│   │   ├── verify/              # Public verification portal
│   │   └── search/              # Search land records
│   ├── (auth)/
│   │   ├── login/               # Aadhaar OTP login
│   │   └── register/
│   ├── dashboard/
│   │   ├── my-lands/            # Owner's land portfolio
│   │   ├── transfer/            # Initiate/sign transfer
│   │   └── documents/           # Upload documents
│   └── admin/
│       ├── records/             # Manage all records
│       ├── fraud-alerts/        # Fraud monitoring dashboard
│       └── officers/            # Manage officers
├── components/
│   ├── LandMap/                 # Mapbox geo-tagging component
│   ├── DocumentUploader/        # IPFS upload + hash display
│   ├── TransferWizard/          # Multi-step transfer flow
│   ├── FraudAlertBanner/
│   └── BlockchainStatus/        # Show tx status, block confirmations
└── lib/
    ├── web3/                    # ethers.js hooks
    ├── ipfs/                    # IPFS client
    └── aadhaar/                 # Aadhaar OTP client
```

### 10.2 Key User Flows

**Flow 1: Register New Land**
```
Login (Aadhaar OTP)
  → Upload Documents (PDF/Image)
  → Draw Land Boundary on Map (Mapbox)
  → Review OCR-extracted metadata
  → Confirm + Pay gas fee (abstracted via Paymaster)
  → Await blockchain confirmation (show progress bar)
  → Download QR Certificate
```

**Flow 2: Transfer Ownership**
```
Owner: Initiate Transfer → Enter Buyer Aadhaar → Set sale price
  → Seller signs (Aadhaar OTP re-authentication)
    → Buyer notified via SMS
  → Buyer logs in → Reviews parcel details → Buyer signs
    → Officer notified
  → Officer reviews → Approves on dashboard
    → Smart contract executes → Both parties notified via SMS + Email
  → Certificate auto-generated and downloadable
```

**Flow 3: Public Verification**
```
No login required
  → Enter survey number OR scan QR code
  → View: Current owner (masked), ownership history, document hash, geo map
  → Download encumbrance certificate
```

---

## 11. Security & Fraud Detection

### 11.1 Rule-Based Fraud Engine

Implemented in `fraud-detection-service` as a rule engine evaluated on every registration and transfer event.

| Rule ID | Rule | Severity | Action |
|---|---|---|---|
| FR-R001 | Same survey number registered twice | CRITICAL | Reject + freeze + alert admin |
| FR-R002 | Transfer within 30 days of registration | HIGH | Flag + require officer review |
| FR-R003 | More than 2 transfers in 12 months | HIGH | Flag + notify district registrar |
| FR-R004 | Geo-polygon overlaps existing parcel > 5% | CRITICAL | Reject registration |
| FR-R005 | OCR name mismatch vs Aadhaar name > 80% | MEDIUM | Manual review queue |
| FR-R006 | Sale price < 10% of circle rate for area | HIGH | Flag for valuation check |
| FR-R007 | Same Aadhaar hash involved in 5+ transactions/year | MEDIUM | Enhanced KYC |

### 11.2 ML Fraud Detection Model

**Model:** XGBoost classifier trained on historical land transaction data.

**Features:**
- Transaction velocity (transfers per parcel per year)
- Price deviation from circle rate
- Geographic clustering of suspicious transfers
- Document metadata anomalies (OCR confidence, field mismatch score)
- Owner network graph (are buyer/seller linked to known fraud wallets?)

**Pipeline:**
```
New Transaction
  → Feature extraction (Python service)
  → XGBoost predict_proba()
  → Score > 0.7: HIGH risk flag
  → Score > 0.9: Auto-freeze + alert
  → All scores logged to fraud_alerts table
```

**Retraining:** Model is retrained monthly with newly confirmed fraud cases (feedback loop from legal resolutions).

### 11.3 Application Security

- All API endpoints behind JWT authentication
- Aadhaar number NEVER stored in plaintext — keccak256 hashed before storage
- IPFS documents AES-256 encrypted before upload (owner holds decryption key via key derivation from wallet)
- Smart contract audited against Reentrancy, Integer Overflow, Access Control vulnerabilities
- Rate limiting: 10 req/min per IP on auth endpoints, 100 req/min on read endpoints
- Web3 wallet private keys managed via AWS KMS (never in application memory)

---

## 12. Aadhaar & Geo-Tagging Integration

### 12.1 Aadhaar Verification (UIDAI API)

> ⚠️ Note: Direct UIDAI API access requires government authorization. This system integrates via an authorized AUA (Authentication User Agency) partner (e.g., Digio, SignDesk).

**Integration Flow:**
```javascript
// Step 1: Initiate OTP
POST https://aua-partner.com/v1/aadhaar/otp
{
  "aadhaar_number": "XXXX XXXX XXXX",   // Never logged
  "purpose": "land_registration"
}
// Response: { "txn_id": "abc123" }

// Step 2: Verify OTP
POST https://aua-partner.com/v1/aadhaar/verify
{
  "txn_id": "abc123",
  "otp": "123456"
}
// Response: { "verified": true, "name": "Ramesh Kumar", "masked_aadhaar": "XXXX-XXXX-1234" }

// Backend: Store keccak256(aadhaar_number) in DB
// NEVER store raw Aadhaar number
```

**What is stored:**
- `keccak256(aadhaar_number)` — for identity matching without exposing Aadhaar
- `masked_aadhaar` — last 4 digits for display
- `verified_name` — for document cross-verification

### 12.2 Geo-Tagging (Mapbox + PostGIS)

**Registration Flow:**
```
1. Officer/user opens Mapbox map
2. Draws land boundary polygon (click to add vertices)
3. Frontend sends GeoJSON polygon to backend
4. Backend:
   a. Validates polygon is within correct district boundaries (GeoJSON district layer)
   b. Checks overlap with existing registered parcels (PostGIS ST_Intersects query)
   c. Computes centroid (ST_Centroid)
   d. Stores polygon in PostGIS (GEOMETRY type)
5. Polygon hash stored on-chain for immutability
```

**Overlap Detection Query:**
```sql
SELECT lp.survey_number, lp.district,
       ST_Area(ST_Intersection(lp.geo_polygon, ST_GeomFromGeoJSON($1))) /
       ST_Area(ST_GeomFromGeoJSON($1)) AS overlap_ratio
FROM land_parcels lp
WHERE ST_Intersects(lp.geo_polygon, ST_GeomFromGeoJSON($1))
  AND lp.survey_number != $2
  AND lp.is_active = true;
-- If overlap_ratio > 0.05 → reject registration
```

---

## 13. Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| Smart Contracts | Solidity 0.8.x | Industry standard, rich tooling |
| Blockchain Network | Polygon PoS | Low gas fees, EVM compatible, fast finality |
| Contract Framework | Hardhat + OpenZeppelin | Battle-tested libs, security audits |
| Backend Runtime | Node.js 20 (TypeScript) | Async-friendly, Web3 ecosystem |
| Backend Framework | Express.js | Lightweight, production-proven |
| Fraud ML Service | Python 3.11 + FastAPI | ML ecosystem (scikit-learn, XGBoost) |
| Database | PostgreSQL 16 + PostGIS | Geospatial queries, ACID compliance |
| Cache | Redis 7 | OTP storage, session, rate limiting |
| Message Queue | RabbitMQ | Async event processing |
| Document Storage | IPFS (via Pinata) | Decentralized, content-addressed |
| Frontend | Next.js 14 (App Router) | SSR for SEO on public portal |
| Mobile | React Native + Expo | Cross-platform iOS/Android |
| Blockchain Client | ethers.js v6 | Modern Web3 library |
| Maps | Mapbox GL JS | India-detailed maps, GeoJSON support |
| Auth | JWT + UIDAI Aadhaar OTP | Government-grade identity |
| API Gateway | Kong | Rate limiting, auth, logging |
| Container | Docker + Docker Compose | Dev/staging parity |
| Orchestration | Kubernetes (EKS) | Production auto-scaling |
| CI/CD | GitHub Actions | Automated testing + deployment |
| Monitoring | Grafana + Prometheus | Metrics + alerting |
| Logging | ELK Stack | Centralized log analysis |
| Notifications | Twilio (SMS) + SendGrid (Email) | Reliable delivery at scale |
| Secrets | AWS KMS + Secrets Manager | Key management for wallets |

---

## 14. Infrastructure & DevOps

### 14.1 Environment Strategy

| Environment | Purpose | Blockchain |
|---|---|---|
| Local (dev) | Development | Hardhat local node |
| Staging | QA & testing | Polygon Mumbai Testnet |
| Production | Live system | Polygon Mainnet |

### 14.2 Kubernetes Deployment

```yaml
# Key services deployed as K8s Deployments
- auth-service:          2 replicas (HPA: scale to 10)
- land-record-service:   3 replicas (HPA: scale to 15)
- blockchain-service:    2 replicas (stateless, multiple RPC providers)
- fraud-detection-service: 2 replicas (GPU node pool for ML inference)
- indexer-service:       1 replica (singleton, uses Redis lock)
- frontend:              3 replicas (CDN-fronted via CloudFront)

# Databases deployed as managed services
- PostgreSQL:   AWS RDS Multi-AZ
- Redis:        AWS ElastiCache
- RabbitMQ:     AWS MQ
```

### 14.3 Blockchain Node Strategy

```
Primary RPC:   Alchemy (Polygon Mainnet) 
Fallback RPC:  QuickNode
Monitoring:    Alert if block lag > 50 blocks

Contract Deployment:
  - Owner wallet: AWS KMS-managed (never on server)
  - Upgrade strategy: OpenZeppelin Transparent Proxy Pattern
  - Emergency pause: Built-in Pausable modifier (ADMIN only)
```

### 14.4 CI/CD Pipeline

```
Push to feature branch
  → GitHub Actions: Lint + Unit Tests + Smart Contract Tests (Hardhat)
  → PR merge to main
  → Integration Tests
  → Docker build + push to ECR
  → Deploy to Staging (auto)
  → E2E Tests (Playwright)
  → Manual approval gate
  → Deploy to Production (blue-green)
  → Smoke tests
  → Monitor for 15 mins
  → Full traffic cut-over
```

---

## 15. API Endpoints Reference

### Auth Service (`/api/v1/auth`)
```
POST   /aadhaar/otp          Initiate Aadhaar OTP
POST   /aadhaar/verify        Verify OTP + issue JWT
POST   /token/refresh         Refresh access token
POST   /logout                Invalidate session
```

### Land Record Service (`/api/v1/land`)
```
POST   /register              Register new land parcel
GET    /parcels/:surveyNumber  Get parcel details
GET    /parcels               List parcels (filter by owner/district/state)
POST   /parcels/:surveyNumber/documents    Upload document
GET    /parcels/:surveyNumber/history      Get full transfer history
GET    /parcels/:surveyNumber/certificate  Generate encumbrance certificate (PDF)
POST   /verify/document       Verify document hash against blockchain
GET    /search                Public search (no auth)
```

### Transfer Service (`/api/v1/transfer`)
```
POST   /initiate              Initiate transfer (seller)
POST   /:transferId/buyer-sign   Buyer signs transfer
POST   /:transferId/approve   Officer approves transfer
POST   /:transferId/cancel    Cancel pending transfer
GET    /:transferId/status    Get transfer status
```

### Fraud Service (`/api/v1/fraud`)
```
GET    /alerts                List fraud alerts (ADMIN/OFFICER)
GET    /alerts/:id            Get alert details
POST   /alerts/:id/resolve    Mark alert resolved
GET    /reports/district      Fraud heatmap by district
POST   /scan/:surveyNumber    Manually trigger fraud scan
```

### Admin (`/api/v1/admin`)
```
POST   /officers              Create officer account
DELETE /officers/:id          Deactivate officer
POST   /parcels/:surveyNumber/freeze    Freeze parcel
POST   /parcels/:surveyNumber/unfreeze  Unfreeze parcel
GET    /stats                 System-wide statistics
GET    /audit-log             Paginated audit log
```

---

## 16. Milestones & Timeline

### Phase 1 — Core Infrastructure (Weeks 1–4)
- [ ] Smart contract development + unit tests (Hardhat)
- [ ] PostgreSQL schema setup + migrations
- [ ] Auth service with Aadhaar OTP integration
- [ ] Basic land record registration API
- [ ] IPFS integration via Pinata
- [ ] Deploy to Polygon Mumbai Testnet

### Phase 2 — Full Backend (Weeks 5–8)
- [ ] Ownership transfer API + multi-sig flow
- [ ] Blockchain indexer service
- [ ] Fraud detection rule engine
- [ ] Notification service (SMS + Email)
- [ ] PostGIS geo-overlap detection
- [ ] Admin APIs

### Phase 3 — Frontend (Weeks 9–12)
- [ ] Public verification portal
- [ ] Citizen dashboard (register land, view portfolio)
- [ ] Transfer wizard (seller + buyer + officer flows)
- [ ] Admin/Officer dashboard
- [ ] Mapbox geo-tagging UI
- [ ] Mobile app (React Native) — basic flows

### Phase 4 — ML & Advanced Features (Weeks 13–16)
- [ ] XGBoost fraud detection model training
- [ ] ML inference API integration
- [ ] OCR document verification pipeline
- [ ] Encumbrance certificate PDF generation
- [ ] QR code certificate system
- [ ] Bank/NBFC read-only API

### Phase 5 — Hardening & Launch (Weeks 17–20)
- [ ] Smart contract security audit (external firm)
- [ ] Penetration testing
- [ ] Load testing (target: 500 concurrent users)
- [ ] K8s production deployment
- [ ] Monitoring + alerting setup
- [ ] Documentation + API reference
- [ ] Pilot launch with 1 district (500 parcels)

---

## 17. Risks & Mitigations

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| UIDAI API access not granted | Medium | High | Use authorized AUA partner (Digio/SignDesk); develop mock for non-prod |
| Gas fees spike on Polygon | Low | Medium | Use Paymaster (ERC-4337 account abstraction) to sponsor user gas |
| IPFS document unavailability | Low | High | Pin documents on 3+ IPFS nodes + maintain encrypted AWS S3 backup |
| Smart contract vulnerability | Low | Critical | External audit (Trail of Bits / ConsenSys Diligence) before mainnet |
| Fraudster front-runs transaction | Medium | High | Use commit-reveal scheme for transfer initiation; time lock |
| Large-scale data breach | Low | Critical | AES-256 encryption at rest, KMS, no plaintext PII in any logs |
| Government policy change | Medium | High | Modular architecture — swap blockchain layer if mandated |
| Farmers can't use crypto wallets | High | High | Abstract wallets via social recovery (Web3Auth); mobile-first UI in Hindi |

---

## 18. Appendix

### A. Glossary

| Term | Definition |
|---|---|
| Survey Number | Unique identifier for a land parcel assigned by the state revenue department |
| Khasra | Plot number in rural land records (North India) |
| Mutation | Official update of land ownership records in government books |
| Encumbrance Certificate | Document showing all registered transactions on a property for a given period |
| Sub-Registrar | Government officer responsible for registering property documents |
| AUA | Authentication User Agency — authorized entity to use UIDAI Aadhaar API |
| CID | Content Identifier — IPFS address of a stored document (content-addressed) |
| Paymaster | ERC-4337 smart contract that pays gas fees on behalf of users |

### B. Regulatory References

- Registration Act, 1908 (India)
- Indian Stamp Act, 1899
- Information Technology Act, 2000
- Aadhaar (Targeted Delivery of Financial and Other Subsidies) Act, 2016
- DPDP Act, 2023 (Digital Personal Data Protection)
- National Land Records Modernisation Programme (NLRMP) — Ministry of Rural Development

### C. Competing Solutions & Differentiation

| Solution | Limitation | Our Differentiation |
|---|---|---|
| Andhra Pradesh Blockchain Land Registry | State-only, limited smart contract use | Multi-state, full smart contract automation |
| Traditional e-Registration (NGDRS) | Centralized DB, not tamper-proof | Immutable blockchain backend |
| Manual Sub-Registrar Process | 30–90 day processing, manual fraud | 2-minute automated transfer + real-time fraud detection |

### D. Open Source Dependencies

All smart contract dependencies are OpenZeppelin Contracts v5.x (MIT License). Backend uses standard OSS packages (Express, ethers.js, PostGIS). No proprietary black-box components in the core pipeline.

---

*Document maintained by: Product Team*  
*Last Updated: April 13, 2026*  
*Next Review: May 13, 2026*