import { Request, Response, NextFunction } from 'express';
import { RateLimiterMemory } from 'rate-limiter-flexible';

const rateLimiter = new RateLimiterMemory({
  keyPrefix: 'rate-limit',
  points: 100, // requests
  duration: 60, // per minute
});

export async function rateLimiterMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const key = req.ip || 'unknown';
    await rateLimiter.consume(key);
    next();
  } catch (err) {
    res.status(429).json({
      error: {
        code: 429,
        message: 'Too many requests',
        retryAfter: 60,
        timestamp: new Date().toISOString()
      }
    });
  }
}

export { rateLimiter };