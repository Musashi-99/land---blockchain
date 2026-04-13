import { prisma } from '../db/client';
import { AppError } from '../middleware/errorHandler';
import { executeTransferOnChain } from './blockchainService';
import { sendSMS, sendEmail, notifyTransferInitiated, notifyTransferSigned, notifyTransferApproved } from './notificationService';

/**
 * Initiate ownership transfer
 */
export async function initiateTransfer(params: {
  surveyNumber: string;
  fromUserId: string;
  toUserId: string;
  salePrice: number;
}): Promise<{ transfer: any; expiresAt: Date }> {
  // Verify parcel exists and is active
  const parcel = await prisma.landParcel.findUnique({
    where: { surveyNumber: params.surveyNumber }
  });

  if (!parcel) {
    throw new AppError('Parcel not found', 404);
  }

  if (!parcel.isActive) {
    throw new AppError('Parcel is not active', 400);
  }

  if (parcel.isFrozen) {
    throw new AppError('Parcel is frozen', 400);
  }

  // Verify ownership
  if (parcel.currentOwnerId !== params.fromUserId) {
    throw new AppError('Not the owner of this parcel', 403);
  }

  // Check for duplicate transfer
  const existing = await prisma.ownershipTransfer.findFirst({
    where: {
      landParcelId: parcel.id,
      status: 'PENDING',
      expiresAt: { gt: new Date() }
    }
  });

  if (existing) {
    throw new AppError('Transfer already in progress', 400);
  }

  // Create transfer record
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 hours

  const transfer = await prisma.ownershipTransfer.create({
    data: {
      landParcelId: parcel.id,
      fromUserId: params.fromUserId,
      toUserId: params.toUserId,
      salePrice: params.salePrice,
      status: 'PENDING',
      expiresAt
    },
    include: {
      fromUser: true,
      toUser: true
    }
  });

  // Notify buyer
  await sendSMS(
    transfer.toUser.walletAddress || 'XXXXX',
    `Transfer initiated for ${params.surveyNumber}. Please sign to accept.`
  );

  return { transfer, expiresAt };
}

/**
 * Seller signs transfer
 */
export async function sellerSign(transferId: string, userId: string): Promise<{ transfer: any }> {
  const transfer = await prisma.ownershipTransfer.findUnique({
    where: { id: transferId },
    include: { fromUser: true, toUser: true }
  });

  if (!transfer) {
    throw new AppError('Transfer not found', 404);
  }

  if (transfer.fromUserId !== userId) {
    throw new AppError('Not authorized to sign', 403);
  }

  if (transfer.sellerSignedAt) {
    throw new AppError('Already signed', 400);
  }

  if (new Date() > transfer.expiresAt) {
    throw new AppError('Transfer expired', 400);
  }

  const updated = await prisma.ownershipTransfer.update({
    where: { id: transferId },
    data: { sellerSignedAt: new Date() },
    include: { toUser: true }
  });

  // Notify buyer
  await sendSMS(
    updated.toUser.walletAddress || 'XXXXX',
    `Seller has signed. Please sign to complete the transfer.`
  );

  return { transfer: updated };
}

/**
 * Buyer signs transfer
 */
export async function buyerSign(transferId: string, userId: string): Promise<{ transfer: any }> {
  const transfer = await prisma.ownershipTransfer.findUnique({
    where: { id: transferId },
    include: { fromUser: true, toUser: true }
  });

  if (!transfer) {
    throw new AppError('Transfer not found', 404);
  }

  if (transfer.toUserId !== userId) {
    throw new AppError('Not authorized to sign', 403);
  }

  if (transfer.buyerSignedAt) {
    throw new AppError('Already signed', 400);
  }

  if (!transfer.sellerSignedAt) {
    throw new AppError('Seller must sign first', 400);
  }

  if (new Date() > transfer.expiresAt) {
    throw new AppError('Transfer expired', 400);
  }

  const updated = await prisma.ownershipTransfer.update({
    where: { id: transferId },
    data: { buyerSignedAt: new Date() },
    include: { fromUser: true }
  });

  // Notify seller
  await sendEmail(
    updated.fromUser.email || 'dev@landregistry.in',
    'Transfer Signed',
    'Buyer has signed the transfer. Waiting for officer approval.'
  );

  return { transfer: updated };
}

/**
 * Officer approves transfer
 */
export async function officerApprove(transferId: string, officerId: string): Promise<{ transfer: any }> {
  const transfer = await prisma.ownershipTransfer.findUnique({
    where: { id: transferId },
    include: { fromUser: true, toUser: true }
  });

  if (!transfer) {
    throw new AppError('Transfer not found', 404);
  }

  if (!transfer.sellerSignedAt || !transfer.buyerSignedAt) {
    throw new AppError('Both parties must sign first', 400);
  }

  if (transfer.officerApprovedAt) {
    throw new AppError('Already approved', 400);
  }

  const updated = await prisma.ownershipTransfer.update({
    where: { id: transferId },
    data: { 
      officerApprovedAt: new Date(),
      officerId: officerId,
      status: 'APPROVED'
    },
    include: { fromUser: true, toUser: true }
  });

  if (transfer.sellerSignedAt && transfer.buyerSignedAt) {
    try {
      const txHash = await executeTransferOnChain(transferId);
      await prisma.ownershipTransfer.update({
        where: { id: transferId },
        data: { 
          blockchainTxHash: txHash.txHash,
          status: 'COMPLETED'
        }
      });
      console.log(`✅ Transfer executed on blockchain: ${transferId}, tx: ${txHash.txHash}`);
    } catch (error) {
      console.error('Blockchain execution failed:', error);
      console.error('⚠️ Reverting transfer to PENDING due to blockchain failure');
      
      await prisma.ownershipTransfer.update({
        where: { id: transferId },
        data: { 
          status: 'PENDING',
          officerApprovedAt: null
        }
      });
      
      throw new AppError('Blockchain execution failed. Transfer has been reverted to PENDING. Please try again.', 500);
    }
  }

  // Notify both parties
  await sendSMS(updated.fromUser.walletAddress || 'XXXXX', 'Transfer approved!');
  await sendSMS(updated.toUser.walletAddress || 'XXXXX', 'Transfer approved! You are the new owner.');

  return { transfer: updated };
}

/**
 * Cancel transfer
 */
export async function cancelTransfer(
  transferId: string, 
  userId: string,
  reason?: string
): Promise<{ transfer: any }> {
  const transfer = await prisma.ownershipTransfer.findUnique({
    where: { id: transferId }
  });

  if (!transfer) {
    throw new AppError('Transfer not found', 404);
  }

  if (transfer.fromUserId !== userId && transfer.toUserId !== userId) {
    throw new AppError('Not authorized', 403);
  }

  const updated = await prisma.ownershipTransfer.update({
    where: { id: transferId },
    data: { status: 'CANCELLED' }
  });

  return { transfer: updated };
}

/**
 * Check for expired transfers and auto-cancel
 */
export async function checkExpiredTransfers(): Promise<number> {
  const result = await prisma.ownershipTransfer.updateMany({
    where: {
      status: 'PENDING',
      expiresAt: { lt: new Date() }
    },
    data: { status: 'CANCELLED' }
  });

  return result.count;
}