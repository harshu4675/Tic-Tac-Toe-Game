import dotenv from 'dotenv';
import path from 'node:path';
import crypto from 'node:crypto';

dotenv.config();

const fallbackAccessSecret = crypto
  .createHash('sha256')
  .update(`scrollblock-access-${process.cwd()}`)
  .digest('hex');

const fallbackRefreshSecret = crypto
  .createHash('sha256')
  .update(`scrollblock-refresh-${process.cwd()}`)
  .digest('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || '0.0.0.0',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  sqliteDbPath: process.env.SQLITE_DB_PATH || path.resolve(process.cwd(), '.data/scrollblock.db'),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || fallbackAccessSecret,
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || fallbackRefreshSecret,
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  aiProvider: (process.env.AI_PROVIDER || 'local').toLowerCase(),
  aiApiKey: (process.env.AI_API_KEY || '').trim(),
  aiBaseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
  aiModel: process.env.AI_MODEL || 'gpt-4o-mini',
  aiTimeoutMs: Number(process.env.AI_TIMEOUT_MS || 12000)
};
