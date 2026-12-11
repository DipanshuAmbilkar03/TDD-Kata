import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

const allowedOrigins = new Set(env.allowedOrigins);
const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const originGuard: RequestHandler = (req, _res, next) => {
  if (!unsafeMethods.has(req.method)) {
    next();
    return;
  }

  const origin = req.get('origin');
  const referer = req.get('referer');

  if (origin && !allowedOrigins.has(origin.replace(/\/$/, ''))) {
    next(
      ApiError.forbidden('This origin is not allowed to make that request.', 'ORIGIN_NOT_ALLOWED'),
    );
    return;
  }

  if (!origin && referer) {
    try {
      const refererOrigin = new URL(referer).origin;
      if (!allowedOrigins.has(refererOrigin)) {
        next(
          ApiError.forbidden(
            'This origin is not allowed to make that request.',
            'ORIGIN_NOT_ALLOWED',
          ),
        );
        return;
      }
    } catch {
      next(ApiError.forbidden('The referrer header is not valid.', 'ORIGIN_NOT_ALLOWED'));
      return;
    }
  }

  next();
};

export const jsonContentTypeGuard: RequestHandler = (req, _res, next) => {
  if (!unsafeMethods.has(req.method)) {
    next();
    return;
  }

  const hasBody =
    Number(req.get('content-length') ?? 0) > 0 || Boolean(req.get('transfer-encoding'));
  if (hasBody && !req.is('application/json')) {
    next(
      new ApiError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Requests with a body must use application/json.',
      ),
    );
    return;
  }

  next();
};

function makeLimiter(options: {
  windowMs: number;
  limit: number;
  message: string;
  skipSuccessfulRequests?: boolean;
}): RequestHandler {
  if (env.rateLimitDisabled) {
    return (_req, _res, next) => next();
  }

  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: options.skipSuccessfulRequests ?? false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: options.message,
        },
      });
    },
  });
}

export const apiLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: 'Too many requests. Please wait a moment and try again.',
});

export const authLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
  skipSuccessfulRequests: true,
});

export const refreshLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  message: 'Too many session refreshes. Please sign in again.',
});

export const bookingLimiter = makeLimiter({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  message: 'Too many booking requests. Please wait a few minutes.',
});

export const adminLimiter = makeLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 180,
  message: 'Too many admin requests. Please wait a moment.',
});

export const permissionsPolicy: RequestHandler = (_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  next();
};
