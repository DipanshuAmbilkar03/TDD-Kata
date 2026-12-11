import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

// Support running from the repo root, the server folder, or a compiled image.
for (const candidate of ['.env', '../.env', '../../.env']) {
  dotenv.config({ path: path.resolve(process.cwd(), candidate), quiet: true });
}

const booleanFromEnv = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return value;
}, z.boolean());

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  APP_ORIGIN: z.string().url().optional(),
  ALLOWED_ORIGINS: z.string().default('http://localhost:5173,http://localhost:4000'),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(0),
  LOG_LEVEL: z.string().default('info'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DATABASE_SSL: booleanFromEnv.default(false),
  TEST_DATABASE_URL: z.string().optional(),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  COOKIE_SECURE: booleanFromEnv.optional(),
  COOKIE_SAMESITE: z.enum(['strict', 'lax', 'none']).default('strict'),

  RATE_LIMIT_DISABLED: booleanFromEnv.default(false),
  MAX_JSON_BODY: z.string().default('16kb'),

  ADMIN_NAME: z.string().trim().min(2).max(80).default('House Admin'),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().min(10).max(72).optional(),
  ADMIN_RESET_PASSWORD: booleanFromEnv.default(false),
  SEED_DEMO: booleanFromEnv.default(false),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
  throw new Error(`Invalid environment configuration:\n${issues.join('\n')}`);
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === 'production';

// Render publishes the public URL at runtime; use it when APP_ORIGIN is not set.
const appOrigin = (
  raw.APP_ORIGIN ??
  process.env.RENDER_EXTERNAL_URL ??
  'http://localhost:5173'
).replace(/\/$/, '');
const allowedOrigins = new Set(
  raw.ALLOWED_ORIGINS.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean)
    .concat(appOrigin),
);

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction,
  isTest: raw.NODE_ENV === 'test',
  isDevelopment: raw.NODE_ENV === 'development',
  port: raw.PORT,
  appOrigin,
  allowedOrigins: [...allowedOrigins],
  trustProxy: raw.TRUST_PROXY,
  logLevel: raw.NODE_ENV === 'test' ? 'silent' : raw.LOG_LEVEL,
  databaseUrl: raw.DATABASE_URL,
  databaseSsl: raw.DATABASE_SSL,
  jwtSecret: raw.JWT_SECRET,
  accessTokenTtl: raw.ACCESS_TOKEN_TTL,
  refreshTokenDays: raw.REFRESH_TOKEN_DAYS,
  bcryptRounds: raw.BCRYPT_ROUNDS,
  cookieSecure: raw.COOKIE_SECURE ?? isProduction,
  cookieSameSite: raw.COOKIE_SAMESITE,
  rateLimitDisabled: raw.RATE_LIMIT_DISABLED || raw.NODE_ENV === 'test',
  maxJsonBody: raw.MAX_JSON_BODY,
  admin: {
    name: raw.ADMIN_NAME,
    email: raw.ADMIN_EMAIL,
    password: raw.ADMIN_PASSWORD,
    resetPassword: raw.ADMIN_RESET_PASSWORD,
  },
  seedDemo: raw.SEED_DEMO,
};
