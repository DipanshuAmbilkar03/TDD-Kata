import { createHash, randomBytes, randomUUID } from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../../config/env';
import { withTransaction, query } from '../../db/pool';
import type { PublicUser, UserRole } from '../../types/models';
import { toPublicUser, type UserRow } from '../users/user.mapper';

const TOKEN_ISSUER = 'admit-one-api';
const TOKEN_AUDIENCE = 'admit-one-web';

const accessPayloadSchema = z.object({
  sub: z.string().uuid(),
  role: z.enum(['user', 'admin']),
  ver: z.number().int().nonnegative(),
  type: z.literal('access'),
  jti: z.string(),
  iat: z.number(),
  exp: z.number(),
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
});

export interface AccessClaims {
  sub: string;
  role: UserRole;
  ver: number;
  jti: string;
}

interface RefreshLookupRow {
  token_id: string;
  family_id: string;
  revoked_at: Date | null;
  expires_at: Date;
  user_id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  token_version: number;
  created_at: Date;
}

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function newRefreshToken(): string {
  return randomBytes(48).toString('base64url');
}

export function signAccessToken(user: Pick<UserRow, 'id' | 'role' | 'token_version'>): string {
  const options: SignOptions = {
    algorithm: 'HS256',
    expiresIn: env.accessTokenTtl as SignOptions['expiresIn'],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    jwtid: randomUUID(),
  };

  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      ver: user.token_version,
      type: 'access',
    },
    env.jwtSecret,
    options,
  );
}

export function verifyAccessToken(token: string): AccessClaims | null {
  try {
    const payload = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
    });

    if (typeof payload === 'string') return null;
    const parsed = accessPayloadSchema.safeParse(payload);
    if (!parsed.success) return null;

    return {
      sub: parsed.data.sub,
      role: parsed.data.role,
      ver: parsed.data.ver,
      jti: parsed.data.jti,
    };
  } catch {
    return null;
  }
}

export async function createSession(user: UserRow): Promise<SessionTokens> {
  const refreshToken = newRefreshToken();
  const expiresAt = new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000);

  await query(
    `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [user.id, hashRefreshToken(refreshToken), randomUUID(), expiresAt],
  );

  return {
    accessToken: signAccessToken(user),
    refreshToken,
  };
}

export interface RotatedSession {
  user: PublicUser;
  tokens: SessionTokens;
}

export interface RotationResult {
  status: 'ok' | 'invalid' | 'reuse';
  session?: RotatedSession;
}

export async function rotateRefreshToken(rawToken: string): Promise<RotationResult> {
  const tokenHash = hashRefreshToken(rawToken);

  return withTransaction(async (client) => {
    const lookup = await client.query<RefreshLookupRow>(
      `SELECT rt.id AS token_id, rt.family_id, rt.revoked_at, rt.expires_at,
              u.id AS user_id, u.name, u.email, u.role, u.is_active, u.token_version, u.created_at
       FROM refresh_tokens rt
       JOIN users u ON u.id = rt.user_id
       WHERE rt.token_hash = $1
       FOR UPDATE OF rt`,
      [tokenHash],
    );

    const row = lookup.rows[0];
    if (!row) return { status: 'invalid' };

    if (row.revoked_at) {
      // A disabled or inactive token family means someone is replaying an old token.
      await client.query(
        `UPDATE refresh_tokens SET revoked_at = COALESCE(revoked_at, now())
         WHERE family_id = $1 AND revoked_at IS NULL`,
        [row.family_id],
      );
      return { status: 'reuse' };
    }

    if (row.expires_at.getTime() <= Date.now() || !row.is_active) {
      await client.query(
        `UPDATE refresh_tokens SET revoked_at = now()
         WHERE family_id = $1 AND revoked_at IS NULL`,
        [row.family_id],
      );
      return { status: 'invalid' };
    }

    const nextToken = newRefreshToken();
    const nextExpiry = new Date(Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000);

    await client.query('UPDATE refresh_tokens SET revoked_at = now() WHERE id = $1', [
      row.token_id,
    ]);
    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [row.user_id, hashRefreshToken(nextToken), row.family_id, nextExpiry],
    );

    const userRow: UserRow = {
      id: row.user_id,
      name: row.name,
      email: row.email,
      role: row.role,
      is_active: row.is_active,
      token_version: row.token_version,
      created_at: row.created_at,
    };

    return {
      status: 'ok',
      session: {
        user: toPublicUser(userRow),
        tokens: {
          accessToken: signAccessToken(userRow),
          refreshToken: nextToken,
        },
      },
    };
  });
}

export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const tokenHash = hashRefreshToken(rawToken);
  await query(
    `UPDATE refresh_tokens
     SET revoked_at = COALESCE(revoked_at, now())
     WHERE family_id = (SELECT family_id FROM refresh_tokens WHERE token_hash = $1)`,
    [tokenHash],
  );
}
