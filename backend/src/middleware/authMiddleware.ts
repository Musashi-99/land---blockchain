import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';

function validateProductionSecrets(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  
  if (isProduction) {
    if (!JWT_SECRET) {
      throw new Error('JWT_SECRET must be set in production environment');
    }
    if (JWT_SECRET === 'dev-secret-key-change-in-production') {
      throw new Error('JWT_SECRET must be changed from default dev value in production');
    }
  } else if (JWT_SECRET === 'dev-secret-key-change-in-production') {
    console.warn('⚠️  WARNING: JWT_SECRET is still default dev value. Change in production!');
  }
}

validateProductionSecrets();

export interface AuthUser {
  id: string;
  aadhaarHash: string;
  walletAddress: string | null;
  role: string;
  district: string | null;
  state: string | null;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  
  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user: AuthUser = {
      id: decoded.sub,
      aadhaarHash: decoded.aadhaarHash,
      walletAddress: decoded.walletAddress || null,
      role: decoded.role,
      district: decoded.district || null,
      state: decoded.state || null
    };
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    next();
  };
}