import path from 'node:path';
import dotenv from 'dotenv';

for (const candidate of ['.env', '../.env', '../../.env']) {
  dotenv.config({ path: path.resolve(process.cwd(), candidate), quiet: true });
}

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgres://admitone:admitone_local_dev_9f2c@localhost:55432/event_ticket_test';
process.env.DATABASE_SSL = 'false';
process.env.JWT_SECRET =
  'test-only-secret-that-is-long-enough-for-hs256-and-not-used-anywhere-else';
process.env.ACCESS_TOKEN_TTL = '15m';
process.env.REFRESH_TOKEN_DAYS = '7';
process.env.BCRYPT_ROUNDS = '4';
process.env.COOKIE_SECURE = 'false';
process.env.COOKIE_SAMESITE = 'strict';
process.env.RATE_LIMIT_DISABLED = 'true';
process.env.LOG_LEVEL = 'silent';
process.env.APP_ORIGIN = 'http://localhost:5173';
process.env.ALLOWED_ORIGINS = 'http://localhost:5173,http://localhost:4000';
process.env.TRUST_PROXY = '0';
process.env.SEED_DEMO = 'false';
