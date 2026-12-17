import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { FREE_FOREVER_POLICY } from '@scrollblock/config';
import { env } from './config/env.js';
import { getStorageMode } from './db/repository.js';
import { getAiProviderStatus } from './services/ai/providers.js';
import { generalRateLimiter, sanitizeInputs } from './middleware/security.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import targetRoutes from './routes/targetRoutes.js';
import usageRoutes from './routes/usageRoutes.js';
import focusRoutes from './routes/focusRoutes.js';
import interruptionRoutes from './routes/interruptionRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import preferenceRoutes from './routes/preferenceRoutes.js';
import privacyRoutes from './routes/privacyRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(
    helmet({
      crossOriginResourcePolicy: false,
      contentSecurityPolicy: false
    })
  );
  app.use(
    cors({
      origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true
    })
  );
  app.use(express.json({ limit: '512kb' }));
  app.use(cookieParser());
  app.use(sanitizeInputs);
  app.use(generalRateLimiter);

  app.get('/api/v1/health', (_req, res) => {
    res.json({
      ok: true,
      data: {
        service: 'ScrollBlock AI API',
        status: 'healthy',
        storageMode: getStorageMode(),
        ai: getAiProviderStatus(),
        policy: FREE_FOREVER_POLICY,
        timestamp: new Date().toISOString()
      }
    });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/targets', targetRoutes);
  app.use('/api/v1/usage', usageRoutes);
  app.use('/api/v1/focus', focusRoutes);
  app.use('/api/v1/interruptions', interruptionRoutes);
  app.use('/api/v1/ai', aiRoutes);
  app.use('/api/v1/preferences', preferenceRoutes);
  app.use('/api/v1/privacy', privacyRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
