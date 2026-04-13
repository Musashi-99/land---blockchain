import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';

interface AuthRequest extends Request {
  user?: any;
}

function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const token = authHeader.substring(7);

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

describe('authenticate middleware', () => {
  let mockReq: Partial<AuthRequest>;
  let mockRes: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {
      headers: {}
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    mockNext = jest.fn();
  });

  test('should return 401 when no authorization header', () => {
    authenticate(mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should return 401 when authorization header does not start with Bearer', () => {
    mockReq.headers = { authorization: 'Basic abc123' };

    authenticate(mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should return 401 for invalid token', () => {
    mockReq.headers = { authorization: 'Bearer invalid-token' };

    authenticate(mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should return 401 for expired token', () => {
    const expiredToken = jwt.sign(
      { sub: 'user-1', role: 'CITIZEN' },
      JWT_SECRET,
      { expiresIn: '-1s' }
    );
    mockReq.headers = { authorization: `Bearer ${expiredToken}` };

    authenticate(mockReq as Request, mockRes as Response, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('should call next with valid token', () => {
    const validToken = jwt.sign(
      { sub: 'user-1', role: 'CITIZEN', aadhaarHash: '0xabc' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    mockReq.headers = { authorization: `Bearer ${validToken}` };

    authenticate(mockReq as Request, mockRes as Response, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect((mockReq as AuthRequest).user).toMatchObject({
      sub: 'user-1',
      role: 'CITIZEN'
    });
    expect(mockRes.status).not.toHaveBeenCalled();
  });
});