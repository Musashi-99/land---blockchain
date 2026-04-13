import { describe, it, expect, beforeAll, beforeEach, afterEach } from '@jest/globals';

describe('Production Secrets Validation', () => {
  const originalEnv: Record<string, string | undefined> = {};

  beforeAll(() => {
    Object.keys(process.env).forEach(key => {
      originalEnv[key] = process.env[key];
    });
  });

  afterEach(() => {
    Object.keys(process.env).forEach(key => {
      if (originalEnv[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalEnv[key];
      }
    });
  });

  describe('JWT_SECRET', () => {
    it('should throw error when JWT_SECRET is not set in production', () => {
      delete process.env.JWT_SECRET;
      process.env.NODE_ENV = 'production';

      expect(() => {
        require('../middleware/authMiddleware.js');
      }).toThrow('JWT_SECRET must be set');
    });

    it('should throw error when JWT_SECRET is default dev value', () => {
      process.env.JWT_SECRET = 'dev-secret-key-change-in-production';
      process.env.NODE_ENV = 'production';

      expect(() => {
        require('../middleware/authMiddleware.js');
      }).toThrow('JWT_SECRET must be changed from default');
    });
  });

  describe('PRIVATE_KEY', () => {
    it('should throw error when PRIVATE_KEY is not set', () => {
      delete process.env.PRIVATE_KEY;

      expect(() => {
        require('../services/blockchainService.js');
      }).toThrow('PRIVATE_KEY must be configured');
    });

    it('should throw error when PRIVATE_KEY is empty', () => {
      process.env.PRIVATE_KEY = '';

      expect(() => {
        require('../services/blockchainService.js');
      }).toThrow('PRIVATE_KEY cannot be empty');
    });
  });

  describe('Contract Addresses', () => {
    it('should throw error when LAND_REGISTRY_ADDRESS is not set', () => {
      delete process.env.LAND_REGISTRY_ADDRESS;

      expect(() => {
        require('../services/blockchainService.js');
      }).toThrow('LAND_REGISTRY_ADDRESS must be configured');
    });
  });
});