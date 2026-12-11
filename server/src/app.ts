import path from 'node:path';
import { existsSync } from 'node:fs';

import compression from 'compression';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { httpLogger } from './lib/logger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  apiLimiter,
  jsonContentTypeGuard,
  originGuard,
  permissionsPolicy,
} from './middleware/security';
import { adminRouter } from './modules/admin/admin.routes';
import { authRouter } from './modules/auth/auth.routes';
import { bookingRouter } from './modules/bookings/booking.routes';
import { eventRouter } from './modules/events/event.routes';
import { healthRouter } from './routes/health.routes';

const allowedOrigins = new Set(env.allowedOrigins);

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.trustProxy);
  app.set('query parser', 'simple');
  app.set('etag', false);

  app.use(httpLogger);
  app.use(permissionsPolicy);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          fontSrc: ["'self'"],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          ...(env.isProduction ? { upgradeInsecureRequests: [] } : {}),
        },
      },
      frameguard: { action: 'deny' },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-origin' },
      crossOriginOpenerPolicy: { policy: 'same-origin' },
      hsts: env.isProduction
        ? { maxAge: 15552000, includeSubDomains: true, preload: false }
        : false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) {
          callback(null, true);
          return;
        }
        // Do not reflect a disallowed origin. The origin guard rejects unsafe
        // requests below; browsers will also block the missing CORS headers.
        callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
      maxAge: 600,
    }),
  );

  app.use(compression());
  app.use(originGuard);
  app.use(jsonContentTypeGuard);
  app.use(
    express.json({ limit: env.maxJsonBody, type: ['application/json', 'application/*+json'] }),
  );
  app.use(cookieParser());

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', apiLimiter);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/events', eventRouter);
  app.use('/api', bookingRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', notFoundHandler);

  // Works from the repo root in production and from the server workspace in dev.
  const clientDist = [
    path.resolve(process.cwd(), 'client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
    path.resolve(process.cwd(), '../../client/dist'),
  ].find((candidate) => existsSync(path.join(candidate, 'index.html')));
  const clientIndex = clientDist ? path.join(clientDist, 'index.html') : null;

  if (clientDist && clientIndex) {
    app.use(
      '/assets',
      express.static(path.join(clientDist, 'assets'), {
        immutable: true,
        maxAge: '1y',
        fallthrough: true,
      }),
    );
    app.use(express.static(clientDist, { index: false, maxAge: '1h', fallthrough: true }));
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(clientIndex);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
