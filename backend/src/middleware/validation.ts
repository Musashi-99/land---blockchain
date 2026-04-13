import { Request, Response, NextFunction } from 'express';

interface ValidationRule {
  type: string;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  enum?: string[];
  required?: boolean;
}

export const landRegisterSchema: Record<string, ValidationRule> = {
  surveyNumber: { type: 'string', minLength: 3, maxLength: 100, required: true },
  district: { type: 'string', minLength: 2, maxLength: 100, required: true },
  state: { type: 'string', minLength: 2, maxLength: 100, required: true },
  taluk: { type: 'string', maxLength: 100, required: false },
  village: { type: 'string', maxLength: 100, required: false },
  areaSqFt: { type: 'number', min: 1, max: 1000000, required: false },
  landType: { type: 'string', enum: ['agricultural', 'residential', 'commercial', 'industrial'], required: false },
};

export const transferInitiateSchema: Record<string, ValidationRule> = {
  surveyNumber: { type: 'string', minLength: 3, required: true },
  fromUserId: { type: 'string', required: true },
  toUserId: { type: 'string', required: true },
  salePrice: { type: 'number', min: 1, required: true }
};

export function validateBody(schema: Record<string, ValidationRule>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: string[] = [];
    const data = req.body;

    for (const field of Object.keys(schema)) {
      const rule = schema[field];
      const value = data[field];

      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value === undefined || value === null) {
        continue;
      }

      if (rule.type === 'string') {
        if (rule.minLength && (value as string).length < rule.minLength) {
          errors.push(`${field} must be at least ${rule.minLength} characters`);
        }
        if (rule.maxLength && (value as string).length > rule.maxLength) {
          errors.push(`${field} must be at most ${rule.maxLength} characters`);
        }
        if (rule.enum && !rule.enum.includes(value as string)) {
          errors.push(`${field} must be one of: ${rule.enum.join(', ')}`);
        }
      }

      if (rule.type === 'number') {
        if (rule.min !== undefined && value < rule.min) {
          errors.push(`${field} must be at least ${rule.min}`);
        }
        if (rule.max !== undefined && value > rule.max) {
          errors.push(`${field} must be at most ${rule.max}`);
        }
      }
    }

    if (errors.length > 0) {
      res.status(400).json({ error: 'Validation failed', details: errors });
      return;
    }

    next();
  };
}