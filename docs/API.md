# Digital Land Registry - API Reference

## Authentication

### POST /api/auth/register
Register new user.

```json
{
  "email": "user@example.com",
  "password": "password123",
  "role": "LANDOWNER|BUYER|OFFICER|ADVOCATE|BANK",
  "aadhaar": "123456789012",
  "name": "John Doe",
  "phone": "+91-9876543210"
}
```

### POST /api/auth/login
Login and receive JWT token.

```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

Response:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": { "id": "1", "email": "user@example.com", "role": "LANDOWNER" }
}
```

## Land Records

### POST /api/land/register
Register new land parcel (LandOwner/Officer only).

```json
{
  "surveyNumber": "MH-PUN-234-56A",
  "state": "Maharashtra",
  "district": "Pune",
  "taluk": "Haveli",
  "village": "Lohegaon",
  "area": 5000,
  "landType": "AGRICULTURAL|RESIDENTIAL|COMMERCIAL|INDUSTRIAL",
  "geoJson": { "type": "Polygon", "coordinates": [...] },
  "documents": ["ipfs://..."]
}
```

### GET /api/land/:id
Get land parcel details.

### GET /api/land?search=MH-PUN-234
Search parcels by survey number.

### POST /api/land/:id/verify
Verify land parcel on-chain.

## Ownership Transfer

### POST /api/transfer/initiate
Initiate ownership transfer.

```json
{
  "landId": "1",
  "buyerEmail": "buyer@example.com",
  "salePrice": 500000,
  "documents": ["ipfs://..."]
}
```

### POST /api/transfer/:id/accept
Accept ownership transfer (Buyer only).

### POST /api/transfer/:id/reject
Reject transfer.

```json
{ "reason": "Dispute on boundary" }
```

### POST /api/transfer/:id/complete
Complete after stamp duty payment.

## Public Verification

### POST /api/verify
Public API - verify parcel ownership.

```json
{ "surveyNumber": "MH-PUN-234-56A" }
```

Response:
```json
{
  "verified": true,
  "parcel": {
    "surveyNumber": "MH-PUN-234-56A",
    "owner": "0x...7123",
    "ownerName": "John Doe",
    "area": 5000,
    "landType": "AGRICULTURAL",
    "lastTransfer": "2024-03-15"
  },
  "onChain": {
    "txHash": "0xabc...",
    "blockNumber": 12345678
  }
}
```

## Admin

### GET /api/admin/land-records
List all land records with pagination.

### GET /api/admin/transfers
List all transfers.

### GET /api/admin/frauds
List flagged fraud attempts.

### POST /api/admin/fraud/:id/investigate
Mark fraud for investigation.

## Bank Integration

### POST /api/bank/loan/eligibility
Check loan eligibility.

```json
{
  "landId": "1",
  "loanAmount": 1000000,
  "bankCode": "SBIN"
}
```

Response:
```json
{
  "eligible": true,
  "maxLoan": 2500000,
  "interestRate": 8.5,
  "documents": ["title-deed", "encumbrance-certificate"]
}
```

## Webhooks

### Transfer Events
```
POST /webhook/transfer-initiated
POST /webhook/transfer-accepted
POST /webhook/transfer-completed
```

Body:
```json
{
  "event": "transfer-initiated",
  "landId": "1",
  "from": "0x...owner",
  "to": "0x...buyer",
  "timestamp": "2024-03-15T10:30:00Z"
}
```