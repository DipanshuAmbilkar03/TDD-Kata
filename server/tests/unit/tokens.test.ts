import { describe, expect, it } from 'vitest';
import {
  hashRefreshToken,
  signAccessToken,
  verifyAccessToken,
} from '../../src/modules/auth/token.service';

const user = {
  id: '7f22a1e1-8e1a-4e4b-8a60-f6a8c7d66db0',
  role: 'admin' as const,
  token_version: 3,
};

describe('access tokens', () => {
  it('signs and verifies a scoped access token', () => {
    const token = signAccessToken(user);
    const claims = verifyAccessToken(token);

    expect(claims).toMatchObject({
      sub: user.id,
      role: 'admin',
      ver: 3,
    });
    expect(claims?.jti).toEqual(expect.any(String));
  });

  it('rejects tampered or unsigned tokens', () => {
    const token = signAccessToken(user);
    const parts = token.split('.');
    const tampered = [parts[0], parts[1], 'invalidsignature'].join('.');

    expect(verifyAccessToken(tampered)).toBeNull();
    expect(verifyAccessToken('not-a-token')).toBeNull();
  });

  it('hashes refresh tokens deterministically without storing the raw value', () => {
    const raw = 'a-raw-refresh-token';
    expect(hashRefreshToken(raw)).toBe(hashRefreshToken(raw));
    expect(hashRefreshToken(raw)).toHaveLength(64);
    expect(hashRefreshToken(raw)).not.toContain(raw);
  });
});
