import { describe, expect, it } from 'vitest';
import { api } from './helpers/app';

describe('security headers', () => {
  it('sets a strict header baseline and never advertises Express', async () => {
    const response = await api.get('/api/health');

    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(response.headers['permissions-policy']).toContain('geolocation=()');
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('returns a consistent JSON envelope for unknown API routes', async () => {
    const response = await api.get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ code: 'ROUTE_NOT_FOUND' });
  });
});

describe('request hardening', () => {
  it('rejects malformed JSON with a clear error', async () => {
    const response = await api
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"broken":');
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects bodies that are too large', async () => {
    const response = await api.post('/api/auth/register').send({
      name: 'A'.repeat(20_000),
      email: 'big@test.local',
      password: 'LargeBody123',
    });
    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('only accepts JSON for requests with bodies', async () => {
    const response = await api
      .post('/api/auth/login')
      .set('Content-Type', 'application/x-www-form-urlencoded')
      .send('email=a@b.com&password=whatever');
    expect(response.status).toBe(415);
    expect(response.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('does not reflect disallowed CORS origins', async () => {
    const response = await api.get('/api/events').set('Origin', 'https://evil.example');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects a foreign referer when an origin is absent', async () => {
    const response = await api
      .post('/api/auth/login')
      .set('Referer', 'https://evil.example/phish')
      .send({ email: 'nobody@test.local', password: 'WrongPassword1' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('rejects unsupported content encodings', async () => {
    const response = await api
      .post('/api/auth/login')
      .set('Content-Encoding', 'compress')
      .send({ email: 'nobody@test.local', password: 'WrongPassword1' });

    expect(response.status).toBe(415);
  });

  it('rejects an invalid bearer token on optional-auth routes', async () => {
    const response = await api
      .get('/api/events/search?includePast=true')
      .set('Authorization', 'Bearer definitely-not-valid');
    expect(response.status).toBe(401);
  });

  it('ignores prototype-polluting query parameters', async () => {
    const response = await api.get('/api/events').query({ '__proto__[polluted]': 'yes' });
    expect(response.status).toBe(200);
  });
});

describe('token hardening', () => {
  it('rejects unsigned "alg: none" tokens', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: '00000000-0000-0000-0000-000000000000',
        role: 'admin',
        ver: 0,
        type: 'access',
        iss: 'admit-one-api',
        aud: 'admit-one-web',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString('base64url');

    const response = await api
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${header}.${payload}.`);
    expect(response.status).toBe(401);
  });
});
