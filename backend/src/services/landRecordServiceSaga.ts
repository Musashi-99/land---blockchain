import crypto from 'crypto';
import { prisma } from '../db/client.js';
import { AppError } from '../middleware/errorHandler.js';
import { registerLandOnChain, executeTransferOnChain } from './blockchainService.js';

export class SagaError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'SagaError';
  }
}

export interface SagaParams {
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
}

export async function registerLandWithSaga(params: SagaParams): Promise<{
  parcel: any;
  ipfsCID: string;
  documentHash: string;
  txHash: string;
}> {
  const { surveyNumber } = params;
  
  const existing = await prisma.landParcel.findUnique({
    where: { surveyNumber }
  });

  if (existing) {
    throw new AppError('Survey number already registered', 400);
  }

  const documentHash = crypto.createHash('sha256').update(params.document).digest('hex');
  const ipfsCID = params.ipfsCID || `QmMock${Date.now()}`;

  let onChainResult: { txHash: string; blockNumber: number } | null = null;

  try {
    onChainResult = await registerLandOnChain({
      surveyNumber: params.surveyNumber,
      district: params.district,
      state: params.state,
      ipfsCID,
      documentHash: '0x' + documentHash,
      aadhaarHash: params.aadhaarHash
    });
  } catch (blockchainError) {
    const error = blockchainError instanceof Error ? blockchainError : new Error(String(blockchainError));
    console.error('Blockchain registration failed:', error.message);
    throw new AppError(`Blockchain registration failed: ${error.message}`, 500);
  }

  try {
    const parcel = await prisma.$transaction(async (tx) => {
      const parcel = await tx.landParcel.create({
        data: {
          surveyNumber: params.surveyNumber,
          district: params.district,
          state: params.state,
          taluk: params.taluk,
          village: params.village,
          areaSqFt: params.areaSqFt as any,
          landType: params.landType || 'agricultural',
          currentOwnerId: params.officerId,
          ipfsCid: ipfsCID,
          documentHash,
          blockchainTxHash: onChainResult!.txHash,
          blockNumber: BigInt(onChainResult!.blockNumber),
        },
        include: { currentOwner: true }
      });

      await tx.document.create({
        data: {
          landParcelId: parcel.id,
          docType: 'SALE_DEED',
          ipfsCid: ipfsCID,
          sha256Hash: documentHash,
          uploadedById: params.officerId
        }
      });

      return parcel;
    });

    console.log(`✅ Land registered: ${params.surveyNumber}, tx: ${onChainResult.txHash}`);
    return {
      parcel,
      ipfsCID,
      documentHash,
      txHash: onChainResult.txHash
    };
  } catch (dbError) {
    const error = dbError instanceof Error ? dbError : new Error(String(dbError));
    console.error('Database registration failed after blockchain success:', error.message);
    console.error(`⚠️ ORPHAN BLOCKCHAIN RECORD: ${onChainResult.txHash} - manual resolution required`);
    
    throw new AppError('Database registration failed. Blockchain transaction may be orphaned. Contact admin.', 500);
  }
}

export async function executeTransferWithSaga(transferId: string): Promise<{
  transfer: any;
  txHash: string;
}> {
  const transfer = await prisma.ownershipTransfer.findUnique({
    where: { id: transferId },
    include: { fromUser: true, toUser: true }
  });

  if (!transfer) {
    throw new AppError('Transfer not found', 404);
  }

  if (transfer.status !== 'APPROVED') {
    throw new AppError('Transfer must be approved before execution', 400);
  }

  if (transfer.blockchainTxHash) {
    throw new AppError('Transfer already executed on blockchain', 400);
  }

  let txHash: string;
  try {
    const result = await executeTransferOnChain(transferId);
    txHash = result.txHash;
  } catch (error) {
    console.error('Blockchain transfer execution failed:', error);
    
    await prisma.ownershipTransfer.update({
      where: { id: transferId },
      data: { status: 'PENDING' }
    });
    
    throw new AppError('Blockchain execution failed. Transfer reverted to APPROVED.', 500);
  }

  const updated = await prisma.ownershipTransfer.update({
    where: { id: transferId },
    data: {
      blockchainTxHash: txHash,
      status: 'COMPLETED'
    }
  });

  console.log(`✅ Transfer executed: ${transferId}, tx: ${txHash}`);
  return { transfer: updated, txHash };
}