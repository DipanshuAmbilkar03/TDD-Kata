import type { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError';
import { verifyAccessToken } from '../modules/auth/token.service';
import { findUserById } from '../modules/users/user.repository';
import { toPublicUser } from '../modules/users/user.mapper';

function readBearerToken(header: string | undefined): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}

async function resolveUser(header: string | undefined) {
  const token = readBearerToken(header);
  if (!token) return { status: 'missing' as const };

  const claims = verifyAccessToken(token);
  if (!claims) return { status: 'invalid' as const };

  const user = await findUserById(claims.sub);
  if (!user || !user.is_active || user.token_version !== claims.ver) {
    return { status: 'invalid' as const };
  }

  return {
    status: 'ok' as const,
    user: toPublicUser(user),
    tokenId: claims.jti,
  };
}

export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const result = await resolveUser(req.get('authorization'));
    if (result.status === 'missing') {
      next(ApiError.unauthorized());
      return;
    }
    if (result.status === 'invalid') {
      next(
        ApiError.unauthorized('Your session has expired. Please sign in again.', 'TOKEN_INVALID'),
      );
      return;
    }

    req.user = result.user;
    req.auth = { tokenId: result.tokenId };
    next();
  } catch (error) {
    next(error);
  }
};

export const optionalAuthenticate: RequestHandler = async (req, _res, next) => {
  try {
    if (!req.get('authorization')) {
      next();
      return;
    }

    const result = await resolveUser(req.get('authorization'));
    if (result.status === 'invalid') {
      next(
        ApiError.unauthorized('Your session has expired. Please sign in again.', 'TOKEN_INVALID'),
      );
      return;
    }
    if (result.status === 'ok') {
      req.user = result.user;
      req.auth = { tokenId: result.tokenId };
    }
    next();
  } catch (error) {
    next(error);
  }
};

export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    next(ApiError.unauthorized());
    return;
  }
  if (req.user.role !== 'admin') {
    next(ApiError.forbidden('Only administrators can perform that action.', 'ADMIN_ONLY'));
    return;
  }
  next();
};
