import { Router, Request, Response } from 'express';
import { prisma } from '../db/client';
import { authenticate, requireRole, AuthRequest } from '../middleware/authMiddleware';

const router = Router();

const authenticateAdmin = [authenticate, requireRole('ADMIN')];
const authenticateOfficer = [authenticate, requireRole('OFFICER', 'ADMIN')];

/**
 * GET /api/v1/admin/stats
 * System statistics - requires ADMIN role
 */
router.get('/stats', ...authenticateAdmin, async (req: AuthRequest, res: Response) => {
  const [totalParcels, pendingTransfers, fraudAlerts] = await Promise.all([
    prisma.landParcel.count(),
    prisma.ownershipTransfer.count({ where: { status: 'PENDING' } }),
    prisma.fraudAlert.count()
  ]);

  res.json({
    totalParcels,
    pendingTransfers,
    fraudAlerts,
    timestamp: new Date().toISOString()
  });
});

/**
 * GET /api/v1/admin/fraud-alerts
 * List fraud alerts - requires OFFICER or ADMIN role
 */
router.get('/fraud-alerts', ...authenticateOfficer, async (req: AuthRequest, res: Response) => {
  const alerts = await prisma.fraudAlert.findMany({
    where: { isResolved: false },
    orderBy: { createdAt: 'desc' },
    take: 50
  });
  res.json(alerts);
});

/**
 * POST /api/v1/admin/fraud-alerts/:id/resolve
 * Requires OFFICER or ADMIN role
 */
router.post('/fraud-alerts/:id/resolve', ...authenticateOfficer, async (req: AuthRequest, res: Response) => {
  const { resolvedById } = req.body;
  const alert = await prisma.fraudAlert.update({
    where: { id: req.params.id },
    data: { isResolved: true, resolvedById, resolvedAt: new Date() }
  });
  res.json(alert);
});

/**
 * GET /api/v1/admin/audit-log
 * Audit log - requires ADMIN role
 */
router.get('/audit-log', ...authenticateAdmin, async (req: AuthRequest, res: Response) => {
  const { page, limit } = req.query;
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    skip: ((Number(page) || 1) - 1) * (Number(limit) || 20),
    take: Number(limit) || 20
  });
  res.json(logs);
});

export default router;