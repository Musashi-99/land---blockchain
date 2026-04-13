import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate } from '../middleware/authMiddleware';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key-change-in-production';

describe('authenticate middleware', () => {
  let mockReq: any;
  let mockRes: any;
  let mockNext: any;

  beforeEach(() => {
    mockReq = { headers: {} };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    mockNext = jest.fn();
  });

  test('returns 401 when no authorization header', () => {
    authenticate(mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 when authorization header does not start with Bearer', () => {
    mockReq.headers = { authorization: 'Basic abc123' };

    authenticate(mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Unauthorized' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 for invalid token', () => {
    mockReq.headers = { authorization: 'Bearer invalid-token' };

    authenticate(mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('returns 401 for expired token', () => {
    const expiredToken = jwt.sign(
      { sub: 'user-1', role: 'CITIZEN' },
      JWT_SECRET,
      { expiresIn: '-1s' }
    );
    mockReq.headers = { authorization: `Bearer ${expiredToken}` };

    authenticate(mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
    expect(mockNext).not.toHaveBeenCalled();
  });

  test('calls next with valid token', () => {
    const validToken = jwt.sign(
      { sub: 'user-1', role: 'CITIZEN', aadhaarHash: '0xabc' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );
    mockReq.headers = { authorization: `Bearer ${validToken}` };

    authenticate(mockReq, mockRes, mockNext);

    expect(mockNext).toHaveBeenCalled();
    expect(mockReq.user).toMatchObject({
      id: 'user-1',
      role: 'CITIZEN'
    });
    expect(mockRes.status).not.toHaveBeenCalled();
  });
});