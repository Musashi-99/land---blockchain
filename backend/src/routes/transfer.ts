import { Router, Request, Response } from 'express';
import { initiateTransfer, sellerSign, buyerSign, officerApprove, cancelTransfer } from '../services/transferService';
import { authenticate, requireRole, AuthRequest } from '../middleware/authMiddleware';

const router = Router();

// Validation helper for authenticated routes
const authenticateTransfer = [authenticate];

const authenticateOfficer = [authenticate, requireRole('OFFICER', 'ADMIN')];

/**
 * POST /api/v1/transfer/initiate
 * Requires authentication - only authenticated users can initiate transfers
 */
router.post('/initiate', ...authenticateTransfer, async (req: AuthRequest, res: Response) => {
  const { surveyNumber, fromUserId, toUserId, salePrice } = req.body;
  const result = await initiateTransfer({ surveyNumber, fromUserId, toUserId, salePrice });
  res.json(result);
});

/**
 * POST /api/v1/transfer/:transferId/seller-sign
 * Requires authentication - only the fromUser can sign
 */
router.post('/:transferId/seller-sign', ...authenticateTransfer, async (req: AuthRequest, res: Response) => {
  const userId = req.body.userId || req.user?.id;
  const result = await sellerSign(req.params.transferId, userId);
  res.json(result);
});

/**
 * POST /api/v1/transfer/:transferId/buyer-sign
 * Requires authentication - only the toUser can sign
 */
router.post('/:transferId/buyer-sign', ...authenticateTransfer, async (req: AuthRequest, res: Response) => {
  const userId = req.body.userId || req.user?.id;
  const result = await buyerSign(req.params.transferId, userId);
  res.json(result);
});

/**
 * POST /api/v1/transfer/:transferId/approve (Officer)
 * Requires OFFICER or ADMIN role
 */
router.post('/:transferId/approve', ...authenticateOfficer, async (req: AuthRequest, res: Response) => {
  const officerId = req.body.officerId || req.user?.id;
  const result = await officerApprove(req.params.transferId, officerId);
  res.json(result);
});

/**
 * POST /api/v1/transfer/:transferId/cancel
 * Requires authentication - only parties involved or admin can cancel
 */
router.post('/:transferId/cancel', ...authenticateTransfer, async (req: AuthRequest, res: Response) => {
  const userId = req.body.userId || req.user?.id;
  const result = await cancelTransfer(req.params.transferId, userId, req.body.reason);
  res.json(result);
});

export default router;