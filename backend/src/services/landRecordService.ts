import crypto from 'crypto';
import { prisma } from '../db/client.js';
import { AppError } from '../middleware/errorHandler.js';
import { registerLandOnChain, verifyDocumentOnChain } from './blockchainService.js';

const PINATA_API_KEY = process.env.PINATA_API_KEY || '';
const PINATA_SECRET_KEY = process.env.PINATA_SECRET_KEY || '';

/**
 * Compute SHA-256 hash
 */
function computeHash(data: Buffer | string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Upload to IPFS via Pinata
 */
async function uploadToIPFS(data: Buffer, filename: string): Promise<string> {
  if (!PINATA_API_KEY || !PINATA_SECRET_KEY) {
    // Mock for development
    return `QmMock${Date.now()}`;
  }

  const formData = new FormData();
  formData.append('file', new Blob([data]), filename);

  const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
    method: 'POST',
    headers: {
      'pinata_api_key': PINATA_API_KEY,
      'pinata_secret_key': PINATA_SECRET_KEY,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new AppError('Failed to upload to IPFS', 500);
  }

  interface PinataResponse {
    IpfsHash: string;
    PinSize: number;
    Timestamp: string;
  }

  const result = await response.json() as PinataResponse;
  return result.IpfsHash;
}

/**
 * Upload backup to S3
 */
async function uploadToS3(data: Buffer, key: string): Promise<string> {
  // Placeholder for S3 upload
  // In production: use AWS SDK
  console.log(`📦 Would upload to S3: ${key}`);
  return `s3://land-registry/${key}`;
}

/**
 * Register new land parcel
 */
export async function registerLand(params: {
  surveyNumber: string;
  district: string;
  state: string;
  taluk?: string;
  village?: string;
  areaSqFt?: number;
  landType?: string;
  document: Buffer;
  documentName: string;
  ipfsCID?: string;
  aadhaarHash: string;
  officerId: string;
}): Promise<{
  parcel: any;
  ipfsCID: string;
  documentHash: string;
  txHash: string;
}> {
  // Check for duplicate survey number
  const existing = await prisma.landParcel.findUnique({
    where: { surveyNumber: params.surveyNumber }
  });

  if (existing) {
    throw new AppError('Survey number already registered', 400);
  }

  // Compute document hash
  const documentHash = computeHash(params.document);
  
  // Upload to IPFS
  const ipfsCID = params.ipfsCID || await uploadToIPFS(params.document, params.documentName);
  
  // Upload backup to S3
  await uploadToS3(params.document, `${params.surveyNumber}-${Date.now()}`);

  // Register on blockchain
  const { txHash, blockNumber } = await registerLandOnChain({
    surveyNumber: params.surveyNumber,
    district: params.district,
    state: params.state,
    ipfsCID,
    documentHash: '0x' + documentHash,
    aadhaarHash: params.aadhaarHash
  });

  // Save to database
  const parcel = await prisma.landParcel.create({
    data: {
      surveyNumber: params.surveyNumber,
      district: params.district,
      state: params.state,
      taluk: params.taluk,
      village: params.village,
      areaSqFt: params.areaSqFt,
      landType: params.landType || 'agricultural',
      currentOwnerId: params.officerId,
      ipfsCid: ipfsCID,
      documentHash,
      blockchainTxHash: txHash,
      blockNumber: blockNumber,
    },
    include: { currentOwner: true }
  });

  // Save document record
  await prisma.document.create({
    data: {
      landParcelId: parcel.id,
      docType: 'SALE_DEED',
      ipfsCid: ipfsCID,
      sha256Hash: documentHash,
      uploadedById: params.officerId
    }
  });

  return {
    parcel,
    ipfsCID,
    documentHash,
    txHash
  };
}

/**
 * Search parcels
 */
export async function searchParcels(params: {
  surveyNumber?: string;
  district?: string;
  state?: string;
  ownerId?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ parcels: any[]; total: number }> {
  const where: any = {};
  
  if (params.surveyNumber) {
    where.surveyNumber = { contains: params.surveyNumber };
  }
  if (params.district) {
    where.district = params.district;
  }
  if (params.state) {
    where.state = params.state;
  }
  if (params.ownerId) {
    where.currentOwnerId = params.ownerId;
  }
  if (params.isActive !== undefined) {
    where.isActive = params.isActive;
  }

  const page = params.page || 1;
  const limit = params.limit || 20;
  const skip = (page - 1) * limit;

  const [parcels, total] = await Promise.all([
    prisma.landParcel.findMany({
      where,
      skip,
      take: limit,
      orderBy: { registeredAt: 'desc' },
      include: { currentOwner: true }
    }),
    prisma.landParcel.count({ where })
  ]);

  return { parcels, total };
}

/**
 * Get parcel by survey number
 */
export async function getParcelBySurveyNumber(surveyNumber: string): Promise<any> {
  const parcel = await prisma.landParcel.findUnique({
    where: { surveyNumber },
    include: {
      currentOwner: true,
      documents: true,
      transfers: {
        orderBy: { createdAt: 'desc' },
        take: 10
      }
    }
  });

  if (!parcel) {
    throw new AppError('Parcel not found', 404);
  }

  return parcel;
}

/**
 * Verify document hash
 */
export async function verifyDocument(surveyNumber: string, documentHash: string): Promise<{
  verified: boolean;
  onChain: boolean;
  dbHash: string;
}> {
  const parcel = await prisma.landParcel.findUnique({
    where: { surveyNumber }
  });

  if (!parcel) {
    throw new AppError('Parcel not found', 404);
  }

  // Check database
  const dbVerified = parcel.documentHash === documentHash;

  // Check blockchain
  let onChainVerified = false;
  try {
    onChainVerified = await verifyDocumentOnChain({
      surveyNumber,
      documentHash: '0x' + documentHash
    });
  } catch (error) {
    console.error('Blockchain verification failed:', error);
  }

  return {
    verified: dbVerified && onChainVerified,
    onChain: onChainVerified,
    dbHash: parcel.documentHash
  };
}

/**
 * Circle rate validation (simplified)
 */
export async function validateCircleRate(
  surveyNumber: string,
  salePrice: number
): Promise<{ valid: boolean; message: string; circleRate: number }> {
  // Simplified circle rate check
  // In production, fetch actual circle rates from government API
  const estimatedCircleRate = 100000; // ₹1 lakh per sq ft (simplified)
  
  if (salePrice < estimatedCircleRate * 0.1) {
    return {
      valid: false,
      message: 'Sale price significantly below circle rate - flagged for review',
      circleRate: estimatedCircleRate
    };
  }

  return {
    valid: true,
    message: 'Circle rate validation passed',
    circleRate: estimatedCircleRate
  };
}