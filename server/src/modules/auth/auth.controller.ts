import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { parse } from '../../utils/parse';
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from './cookies';
import { loginSchema, registerSchema } from './auth.schemas';
import { loginUser, registerUser } from './auth.service';
import { toPublicUser } from '../users/user.mapper';
import { createSession, revokeRefreshToken, rotateRefreshToken } from './token.service';

export async function register(req: Request, res: Response): Promise<void> {
  const input = parse(registerSchema, req.body);
  const user = await registerUser(input);
  const tokens = await createSession(user);

  setRefreshCookie(res, tokens.refreshToken);
  res.status(201).json({
    data: {
      user: toPublicUser(user),
      accessToken: tokens.accessToken,
    },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const input = parse(loginSchema, req.body);
  const user = await loginUser(input);
  const tokens = await createSession(user);

  setRefreshCookie(res, tokens.refreshToken);
  res.status(200).json({
    data: {
      user: toPublicUser(user),
      accessToken: tokens.accessToken,
    },
  });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_COOKIE];
  if (typeof rawToken !== 'string' || !rawToken) {
    throw ApiError.unauthorized('No refresh token was provided.', 'REFRESH_REQUIRED');
  }

  const result = await rotateRefreshToken(rawToken);
  if (result.status !== 'ok' || !result.session) {
    clearRefreshCookie(res);
    throw ApiError.unauthorized(
      'Your session is no longer valid. Please sign in again.',
      'REFRESH_INVALID',
    );
  }

  setRefreshCookie(res, result.session.tokens.refreshToken);
  res.status(200).json({
    data: {
      user: result.session.user,
      accessToken: result.session.tokens.accessToken,
    },
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_COOKIE];
  if (typeof rawToken === 'string' && rawToken) {
    await revokeRefreshToken(rawToken);
  }
  clearRefreshCookie(res);
  res.status(204).end();
}

export async function me(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  res.status(200).json({ data: { user: req.user } });
}
