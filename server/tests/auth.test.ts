import { describe, expect, it } from 'vitest';
import { api, createAgent } from './helpers/app';
import { createUser, DEFAULT_PASSWORD } from './helpers/db';
import { makeAdmin, makeUser } from './helpers/factories';

describe('POST /api/auth/register', () => {
  it('creates a user, hashes the password, and starts a session', async () => {
    const response = await api.post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ADA@Example.com',
      password: 'Analytical1',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user).toMatchObject({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user',
    });
    expect(response.body.data.user).not.toHaveProperty('password');
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
    expect(response.body.data.accessToken).toEqual(expect.any(String));

    const cookie = response.headers['set-cookie']?.[0];
    expect(cookie).toContain('admitone_refresh=');
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');

    const stored = await import('../src/db/pool').then(({ query }) =>
      query<{ password_hash: string }>('SELECT password_hash FROM users WHERE email = $1', [
        'ada@example.com',
      ]),
    );
    expect(stored.rows[0]?.password_hash).not.toBe('Analytical1');
    expect(stored.rows[0]?.password_hash.startsWith('$2')).toBe(true);
  });

  it('rejects a duplicate email regardless of casing', async () => {
    await createUser({ email: 'duplicate@test.local' });

    const response = await api.post('/api/auth/register').send({
      name: 'Someone Else',
      email: 'Duplicate@Test.Local',
      password: 'AnotherPass123',
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_IN_USE');
  });

  it('returns field-level validation errors for weak input', async () => {
    const response = await api.post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.fields.length).toBeGreaterThanOrEqual(3);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with a case-insensitive email and returns an access token', async () => {
    await createUser({ email: 'login@test.local' });

    const response = await api.post('/api/auth/login').send({
      email: 'LOGIN@test.local',
      password: DEFAULT_PASSWORD,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.body.data.user.email).toBe('login@test.local');
  });

  it('returns a generic error for a wrong password and locks after repeated failures', async () => {
    await createUser({ email: 'lock@test.local' });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await api.post('/api/auth/login').send({
        email: 'lock@test.local',
        password: 'WrongPassword1',
      });
      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    }

    const locked = await api.post('/api/auth/login').send({
      email: 'lock@test.local',
      password: DEFAULT_PASSWORD,
    });

    expect(locked.status).toBe(429);
    expect(locked.body.error.code).toBe('ACCOUNT_LOCKED');
  });

  it('does not reveal whether an email exists', async () => {
    const response = await api.post('/api/auth/login').send({
      email: 'nobody@test.local',
      password: 'WrongPassword1',
    });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('Email or password is incorrect.');
  });

  it('refuses deactivated accounts', async () => {
    const user = await createUser({ email: 'disabled@test.local' });
    const { query } = await import('../src/db/pool');
    await query('UPDATE users SET is_active = FALSE WHERE id = $1', [user.id]);

    const response = await api.post('/api/auth/login').send({
      email: 'disabled@test.local',
      password: DEFAULT_PASSWORD,
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('invalidates an access token when the token version changes', async () => {
    const user = await makeUser({ email: 'version@test.local' });
    const { query } = await import('../src/db/pool');
    await query('UPDATE users SET token_version = token_version + 1 WHERE id = $1', [user.id]);

    const response = await api.get('/api/auth/me').set('Authorization', `Bearer ${user.token}`);

    expect(response.status).toBe(401);
  });
});

describe('session lifecycle', () => {
  it('refreshes with the HttpOnly cookie and invalidates it on logout', async () => {
    await createUser({ email: 'refresh@test.local' });
    const agent = createAgent();

    const login = await agent.post('/api/auth/login').send({
      email: 'refresh@test.local',
      password: DEFAULT_PASSWORD,
    });
    expect(login.status).toBe(200);

    const refreshed = await agent.post('/api/auth/refresh').send({});
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toEqual(expect.any(String));

    const me = await agent
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${refreshed.body.data.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('refresh@test.local');

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);

    const afterLogout = await agent.post('/api/auth/refresh').send({});
    expect(afterLogout.status).toBe(401);
  });

  it('rejects missing and tampered access tokens', async () => {
    const missing = await api.get('/api/auth/me');
    expect(missing.status).toBe(401);

    const tampered = await api.get('/api/auth/me').set('Authorization', 'Bearer not.a.real.token');
    expect(tampered.status).toBe(401);
    expect(tampered.body.error.code).toBe('TOKEN_INVALID');
  });

  it('rotates refresh tokens and detects replay of an old token', async () => {
    await createUser({ email: 'replay@test.local' });
    const login = await api.post('/api/auth/login').send({
      email: 'replay@test.local',
      password: DEFAULT_PASSWORD,
    });
    const oldCookie = login.headers['set-cookie']?.[0]?.split(';')[0];
    expect(oldCookie).toBeTruthy();

    const firstRefresh = await api
      .post('/api/auth/refresh')
      .set('Cookie', oldCookie as string)
      .send({});
    expect(firstRefresh.status).toBe(200);
    const newCookie = firstRefresh.headers['set-cookie']?.[0]?.split(';')[0];
    expect(newCookie).toBeTruthy();
    expect(newCookie).not.toBe(oldCookie);

    const replay = await api
      .post('/api/auth/refresh')
      .set('Cookie', oldCookie as string)
      .send({});
    expect(replay.status).toBe(401);

    // Replay detection revokes the whole token family, including the new token.
    const familyRevoked = await api
      .post('/api/auth/refresh')
      .set('Cookie', newCookie as string)
      .send({});
    expect(familyRevoked.status).toBe(401);
  });

  it('rejects unknown and expired refresh tokens', async () => {
    const unknown = await api
      .post('/api/auth/refresh')
      .set('Cookie', 'admitone_refresh=not-a-real-token')
      .send({});
    expect(unknown.status).toBe(401);

    await createUser({ email: 'expired@test.local' });
    const login = await api.post('/api/auth/login').send({
      email: 'expired@test.local',
      password: DEFAULT_PASSWORD,
    });
    const cookie = login.headers['set-cookie']?.[0]?.split(';')[0] as string;
    const { query } = await import('../src/db/pool');
    await query("UPDATE refresh_tokens SET expires_at = now() - interval '1 day'");

    const expired = await api.post('/api/auth/refresh').set('Cookie', cookie).send({});
    expect(expired.status).toBe(401);
  });
});

describe('authorization', () => {
  it('allows only admins through admin routes', async () => {
    const user = await makeUser();
    const admin = await makeAdmin({ email: 'admin2@test.local' });

    const forbidden = await api
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${user.token}`);
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('ADMIN_ONLY');

    const allowed = await api.get('/api/admin/stats').set('Authorization', `Bearer ${admin.token}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data).toMatchObject({
      upcomingEvents: 0,
      totalEvents: 0,
      confirmedBookings: 0,
    });
  });
});

describe('origin guard', () => {
  it('rejects state-changing requests from a foreign origin', async () => {
    const response = await api
      .post('/api/auth/login')
      .set('Origin', 'https://evil.example')
      .send({ email: 'nobody@test.local', password: 'WrongPassword1' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('ORIGIN_NOT_ALLOWED');
  });

  it('allows the configured origin', async () => {
    const response = await api
      .post('/api/auth/login')
      .set('Origin', 'http://localhost:5173')
      .send({ email: 'nobody@test.local', password: 'WrongPassword1' });

    expect(response.status).toBe(401);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});
