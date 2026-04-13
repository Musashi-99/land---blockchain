import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import landRoutes from './routes/land';
import transferRoutes from './routes/transfer';
import adminRoutes from './routes/admin';
import bankRoutes from './routes/bank';
import { errorHandler } from './middleware/errorHandler';
import { rateLimiterMiddleware } from './middleware/rateLimiter';
import { requestLogger } from './middleware/requestLogger';

dotenv.config();

const app: Express = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
const allowedOrigins = process.env.CORS_ORIGIN?.split(',').filter(Boolean) || [];
const corsOptions: any = {};

if (allowedOrigins.length > 0) {
  corsOptions.origin = allowedOrigins;
  corsOptions.credentials = true;
} else if (process.env.NODE_ENV !== 'production') {
  corsOptions.origin = true;
}

app.use(cors(corsOptions));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Logging
app.use(morgan('combined'));
app.use(requestLogger);

// Rate limiting (global)
app.use(rateLimiterMiddleware);

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    service: 'land-registry-backend'
  });
});

// Metrics endpoint
app.get('/metrics', (req: Request, res: Response) => {
  res.json({
    requests: {
      total: 'N/A',
    },
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/land', landRoutes);
app.use('/api/v1/transfer', transferRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/bank', bankRoutes);

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.path} not found`,
    timestamp: new Date().toISOString()
  });
});

// Error handler
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║  🚀 Land Registry Backend API                          ║
║  ─────────────────────────────────────────────────────  ║
║  Port: ${PORT}                                        ║
║  Mode: ${process.env.NODE_ENV || 'development'}                         ║
║  Time: ${new Date().toISOString()}               ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});

export default app;