import { Router, Request, Response } from 'express';
import { requestAadhaarOTP, verifyAadhaarOTP, refreshToken, loginWithWallet, verifyToken } from '../services/authService';

const router = Router();

/**
 * POST /api/v1/auth/aadhaar/otp
 * Request Aadhaar OTP
 */
router.post('/aadhaar/otp', async (req: Request, res: Response) => {
  const { aadhaar } = req.body;
  
  if (!aadhaar) {
    return res.status(400).json({ error: 'Aadhaar required' });
  }
  
  const { txnId } = await requestAadhaarOTP(aadhaar);
  res.json({ txnId, message: 'OTP sent' });
});

/**
 * POST /api/v1/auth/aadhaar/verify
 * Verify OTP and get JWT
 */
router.post('/aadhaar/verify', async (req: Request, res: Response) => {
  const { txnId, otp, walletAddress } = req.body;
  
  if (!txnId || !otp) {
    return res.status(400).json({ error: 'txnId and otp required' });
  }
  
  const tokens = await verifyAadhaarOTP(txnId, otp, walletAddress);
  res.json(tokens);
});

/**
 * POST /api/v1/auth/wallet/login
 * Login with wallet (Web3Auth)
 */
router.post('/wallet/login', async (req: Request, res: Response) => {
  const { walletAddress, signature, message } = req.body;
  
  if (!walletAddress || !signature) {
    return res.status(400).json({ error: 'walletAddress and signature required' });
  }
  
  const tokens = await loginWithWallet(walletAddress, signature, message || 'Login to Land Registry');
  res.json(tokens);
});

/**
 * POST /api/v1/auth/token/refresh
 * Refresh access token
 */
router.post('/token/refresh', async (req: Request, res: Response) => {
  const { refreshToken: token } = req.body;
  
  if (!token) {
    return res.status(400).json({ error: 'refreshToken required' });
  }
  
  const tokens = await refreshToken(token);
  res.json(tokens);
});

/**
 * GET /api/v1/auth/me
 * Get current user
 */
router.get('/me', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const token = authHeader.substring(7);
  const user = verifyToken(token);
  
  res.json(user);
});

export default router;