# Digital Land Registry - Deployment Guide

## Prerequisites

- Node.js 18+
- Docker & Docker Compose
- Polygon Mumbai testnet MATIC (get from https://faucet.polygon.technology/)
- PostgreSQL 14+ with PostGIS extension

## Local Development

### 1. Smart Contracts

```bash
cd contracts
npm install
cp .env.example .env
# Edit .env with your private key and RPC URL
npm run deploy:local
```

### 2. Backend

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma db push
npm run dev
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 4. Full Stack (Docker)

```bash
docker-compose up -d
```

## Polygon Mumbai Testnet Deployment

### 1. Deploy Smart Contracts

```bash
cd contracts
npm run deploy:mumbai
```

Save the deployed contract addresses:

- LandRegistry: `0x...`
- LandTransfer: `0x...`

### 2. Deploy Backend

```bash
cd backend
export DATABASE_URL=postgresql://...
export POLYGON_RPC_URL=https://rpc-mumbai.polygon.land
export PRIVATE_KEY=...
npm run build
docker build -t land-registry-backend:latest .
docker run -d -p 3000:3000 land-registry-backend:latest
```

### 3. Deploy Frontend

```bash
cd frontend
export NEXT_PUBLIC_API_URL=http://localhost:3000
export NEXT_PUBLIC_BLOCKCHAIN_EXPLORER=https://mumbai.polygonscan.com
npm run build
docker build -t land-registry-frontend:latest .
docker run -d -p 3001:3000 land-registry-frontend:latest
```

## Kubernetes Production

```bash
kubectl apply -f k8s/
```

## Verification

- Frontend: http://localhost:3001/verify
- Backend Health: http://localhost:3000/health
- Blockchain: https://mumbai.polygonscan.com/address/<LandRegistry>