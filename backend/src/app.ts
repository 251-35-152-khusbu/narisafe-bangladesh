import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import overviewRoutes from './routes/overviewRoutes.js';
import mapRoutes from './routes/mapRoutes.js';
import statisticsRoutes from './routes/statisticsRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import networkRoutes from './routes/networkRoutes.js';
import trendsRoutes from './routes/trendsRoutes.js';
import routesRoutes from './routes/routesRoutes.js';
import authRoutes from './routes/authRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import companionRoutes from './routes/companionRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin.split(',').map((origin) => origin.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMaxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests. Please try again later.',
    },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'NariSafe Bangladesh API',
      version: '1.0.0',
      dbMode: env.dbMode,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', overviewRoutes);
  app.use('/api', mapRoutes);
  app.use('/api', statisticsRoutes);
  app.use('/api', newsRoutes);
  app.use('/api', incidentRoutes);
  app.use('/api', networkRoutes);
  app.use('/api', trendsRoutes);
  app.use('/api', routesRoutes);
  app.use('/api', authRoutes);
  app.use('/api', emergencyRoutes);
  app.use('/api', adminRoutes);
  app.use('/api', companionRoutes);

  app.use((_req, res) => {
    res.status(404).json({
      success: false,
      error: 'Endpoint not found',
    });
  });

  return app;
}
