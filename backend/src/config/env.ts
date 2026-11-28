import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (!process.env.VERCEL) {
  try {
    if (typeof import.meta?.url === 'string') {
      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);
      dotenv.config({ path: path.resolve(__dirname, '../../.env') });
      dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
    } else {
      dotenv.config();
    }
  } catch {
    // Ignore missing .env in serverless environments
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 5000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-narisafe-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS ?? 10),
  dbMode: (process.env.DB_MODE ?? (process.env.DATABASE_URL ? 'postgres' : 'local')) as 'postgres' | 'local',
  databaseUrl: process.env.DATABASE_URL ?? '',
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS ?? 15 * 60 * 1000),
  rateLimitMaxRequests: Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? 200),
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX ?? 20),
};
