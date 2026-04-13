import { describe, it, expect, beforeAll } from '@jest/globals';
import express, { Express, Request, Response } from 'express';
import request from 'supertest';

describe('Admin Routes - Authentication', () => {
  let app: Express;

  beforeAll(async () => {
    app = express();
    app.use(express.json());
    
    const adminRoutes = await import('../routes/admin.js');
    app.use('/api/v1/admin', adminRoutes.default);
    
    app.use((err: any, req: Request, res: Response, next: any) => {
      res.status(err.statusCode || 500).json({ error: err.message });
    });
  });

  describe('GET /api/v1/admin/stats', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app).get('/api/v1/admin/stats');

      expect(response.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
    });

    it('should return 403 when user is not ADMIN', async () => {
      const response = await request(app)
        .get('/api/v1/admin/stats')
        .set('Authorization', 'Bearer citizen-token');

      expect(response.status).toBe(403);
    });
  });

  describe('GET /api/v1/admin/fraud-alerts', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app).get('/api/v1/admin/fraud-alerts');

      expect(response.status).toBe(401);
    });

    it('should return 403 when user is CITIZEN', async () => {
      const response = await request(app)
        .get('/api/v1/admin/fraud-alerts')
        .set('Authorization', 'Bearer citizen-token');

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/v1/admin/fraud-alerts/:id/resolve', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app)
        .post('/api/v1/admin/fraud-alerts/alert-123/resolve')
        .send({ resolvedById: 'user-1' });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/admin/audit-log', () => {
    it('should return 401 when no authentication provided', async () => {
      const response = await request(app).get('/api/v1/admin/audit-log');

      expect(response.status).toBe(401);
    });
  });
});