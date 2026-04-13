import { Router, Request, Response } from 'express';
import { prisma } from '../db/client.js';

const router = Router();

function authenticateAPIKey(req: Request, res: Response, next: Function) {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey || apiKey !== process.env.BANK_API_KEY) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  next();
}

/**
 * GET /api/v1/bank/parcels/:surveyNumber
 * Get parcel for bank verification (read-only)
 */
router.get('/parcels/:surveyNumber', authenticateAPIKey, async (req: Request, res: Response) => {
  const parcel = await prisma.landParcel.findUnique({
    where: { surveyNumber: req.params.surveyNumber },
    include: { currentOwner: true }
  });

  if (!parcel) {
    return res.status(404).json({ error: 'Parcel not found' });
  }

  res.json({
    surveyNumber: parcel.surveyNumber,
    district: parcel.district,
    state: parcel.state,
    isActive: parcel.isActive,
    isFrozen: parcel.isFrozen,
    ownerAddress: parcel.currentOwner?.walletAddress,
    lastTransfer: parcel.lastTransferAt
  });
});

/**
 * GET /api/v1/bank/verify/no-fraud/:surveyNumber
 * Get fraud certificate
 */
router.get('/verify/no-fraud/:surveyNumber', authenticateAPIKey, async (req: Request, res: Response) => {
  const parcel = await prisma.landParcel.findUnique({
    where: { surveyNumber: req.params.surveyNumber }
  });

  const activeAlerts = parcel
    ? await prisma.fraudAlert.count({
        where: {
          landParcelId: parcel.id,
          isResolved: false
        }
      })
    : 0;

  res.json({
    surveyNumber: req.params.surveyNumber,
    hasNoFraud: !parcel?.isFrozen && activeAlerts === 0,
    isFrozen: parcel?.isFrozen || false,
    activeAlerts,
    verifiedAt: new Date().toISOString()
  });
});

export default router;