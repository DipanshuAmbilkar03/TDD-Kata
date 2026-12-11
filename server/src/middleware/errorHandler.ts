import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { logger } from '../lib/logger';
import { ApiError } from '../utils/ApiError';

interface DatabaseErrorLike {
  code?: string;
  constraint?: string;
  detail?: string;
}

function mapDatabaseError(error: DatabaseErrorLike): ApiError | null {
  if (error.code === '23505') {
    if (error.constraint === 'users_email_lower_uidx') {
      return ApiError.conflict(
        'An account with that email already exists.',
        undefined,
        'EMAIL_IN_USE',
      );
    }
    if (error.constraint === 'events_code_upper_uidx') {
      return ApiError.conflict(
        'That event code is already in use. Choose a different code.',
        undefined,
        'EVENT_CODE_TAKEN',
      );
    }
    return ApiError.conflict('That record already exists.', undefined, 'DUPLICATE');
  }

  if (error.code === '23503') {
    return ApiError.conflict(
      'This record is still referenced and cannot be changed.',
      undefined,
      'REFERENCE',
    );
  }

  if (error.code === '23514' || error.code === '22P02') {
    return ApiError.badRequest('One or more values are not valid.', undefined, 'INVALID_VALUE');
  }

  return null;
}

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(
    ApiError.notFound(`No API route matches ${req.method} ${req.originalUrl}.`, 'ROUTE_NOT_FOUND'),
  );
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  let apiError: ApiError | null = null;

  if (error instanceof ApiError) {
    apiError = error;
  } else if (error instanceof ZodError) {
    apiError = new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', {
      fields: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
  } else {
    const type = (error as { type?: string }).type;
    if (type === 'entity.too.large') {
      apiError = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
    } else if (type === 'entity.parse.failed') {
      apiError = ApiError.badRequest(
        'The request body is not valid JSON.',
        undefined,
        'INVALID_JSON',
      );
    } else if (type === 'encoding.unsupported') {
      apiError = new ApiError(
        415,
        'UNSUPPORTED_ENCODING',
        'That content encoding is not supported.',
      );
    } else {
      apiError = mapDatabaseError(error as DatabaseErrorLike);
    }
  }

  if (!apiError) {
    logger.error(
      {
        err: error,
        requestId: (req as { id?: string }).id,
        method: req.method,
        url: req.originalUrl,
      },
      'Unhandled request error',
    );
    apiError = new ApiError(
      500,
      'INTERNAL_ERROR',
      env.isProduction ? 'Something went wrong on our side.' : String((error as Error).message),
    );
  }

  if (apiError.status >= 500) {
    logger.error(
      {
        err: error,
        requestId: (req as { id?: string }).id,
        method: req.method,
        url: req.originalUrl,
      },
      'Request failed',
    );
  }

  res.status(apiError.status).json({
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details !== undefined ? { details: apiError.details } : {}),
    },
  });
};
