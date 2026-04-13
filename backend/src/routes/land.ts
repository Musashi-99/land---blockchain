import { Router, Request, Response } from 'express';
import { registerLand, searchParcels, getParcelBySurveyNumber, verifyDocument } from '../services/landRecordService';
import { authenticate, requireRole } from '../middleware/authMiddleware';
import { validateBody, landRegisterSchema } from '../middleware/validation';

const router = Router();

/**
 * POST /api/v1/land/register
 * Register a new land parcel
 */
router.post('/register', authenticate, validateBody(landRegisterSchema), async (req: Request, res: Response) => {
  const { surveyNumber, district, state, taluk, village, areaSqFt, landType, documentBase64, documentName } = req.body;
  
  const result = await registerLand({
    surveyNumber,
    district,
    state,
    taluk,
    village,
    areaSqFt,
    landType,
    document: Buffer.from(documentBase64 || '', 'base64'),
    documentName: documentName || 'document.pdf',
    aadhaarHash: '0xplaceholder',
    officerId: 'placeholder'
  });

  res.json(result);
});

/**
 * GET /api/v1/land/parcels/:surveyNumber
 * Get parcel details
 */
router.get('/parcels/:surveyNumber', async (req: Request, res: Response) => {
  const parcel = await getParcelBySurveyNumber(req.params.surveyNumber);
  res.json(parcel);
});

/**
 * GET /api/v1/land/search
 * Search parcels
 */
router.get('/search', async (req: Request, res: Response) => {
  const { district, state, page, limit } = req.query;
  const result = await searchParcels({
    district: district as string,
    state: state as string,
    page: Number(page) || 1,
    limit: Number(limit) || 20
  });
  res.json(result);
});

/**
 * POST /api/v1/land/verify/document
 * Verify document hash
 */
router.post('/verify/document', async (req: Request, res: Response) => {
  const { surveyNumber, documentHash } = req.body;
  const result = await verifyDocument(surveyNumber, documentHash);
  res.json(result);
});

export default router;