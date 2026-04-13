import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';
import express, { Express, Request, Response } from 'express';
import request from 'supertest';

describe('Transfer Routes - Authentication', () => {
  let app: Express;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    
    const transferRoutes = await import('../routes/transfer.js');
    app.use('/api/v1/transfer', transferRoutes.default);
    
    app.use((err: any, req: Request, res: Response, next: any) => {
      res.status(err.statusCode || 500).json({ error: err.message });
    });
  });

  describe('POST /api/v1/transfer/initiate', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app)
        .post('/api/v1/transfer/initiate')
        .send({
          surveyNumber: 'TEST-123',
          fromUserId: 'user-1',
          toUserId: 'user-2',
          salePrice: 100000
        });

      expect(response.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .post('/api/v1/transfer/initiate')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          surveyNumber: 'TEST-123',
          fromUserId: 'user-1',
          toUserId: 'user-2',
          salePrice: 100000
        });

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/transfer/:transferId/seller-sign', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app)
        .post('/api/v1/transfer/abc-123/seller-sign')
        .send({ userId: 'user-1' });

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/transfer/:transferId/approve', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app)
        .post('/api/v1/transfer/abc-123/approve')
        .send({ officerId: 'officer-1' });

      expect(response.status).toBe(401);
    });

    it('should return 403 when user is not officer', async () => {
      const response = await request(app)
        .post('/api/v1/transfer/abc-123/approve')
        .set('Authorization', 'Bearer citizen-token')
        .send({ officerId: 'officer-1' });

      expect(response.status).toBe(403);
    });
  });
});