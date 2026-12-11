import { query } from '../../src/db/pool';
import { hashPassword } from '../../src/modules/auth/password';
import type { UserRole } from '../../src/types/models';

export const DEFAULT_PASSWORD = 'CorrectHorse42!';

export interface TestUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password: string;
}

export async function resetDatabase(): Promise<void> {
  await query('TRUNCATE TABLE bookings, refresh_tokens, events, users RESTART IDENTITY CASCADE');
}

export async function createUser(
  options: {
    role?: UserRole;
    email?: string;
    name?: string;
    password?: string;
  } = {},
): Promise<TestUser> {
  const role = options.role ?? 'user';
  const email = options.email ?? (role === 'admin' ? 'admin@test.local' : 'user@test.local');
  const name = options.name ?? (role === 'admin' ? 'Test Admin' : 'Test User');
  const password = options.password ?? DEFAULT_PASSWORD;
  const passwordHash = await hashPassword(password);

  const result = await query<{ id: string; email: string }>(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, email`,
    [name, email, passwordHash, role],
  );

  const row = result.rows[0];
  if (!row) throw new Error('Test user was not created.');
  return { id: row.id, name, email: row.email, role, password };
}

export async function setEventStartAt(eventId: string, startAt: Date): Promise<void> {
  await query('UPDATE events SET start_at = $2 WHERE id = $1', [eventId, startAt]);
}

export async function getSeatCount(eventId: string): Promise<{ total: number; available: number }> {
  const result = await query<{ seats_total: number; seats_available: number }>(
    'SELECT seats_total, seats_available FROM events WHERE id = $1',
    [eventId],
  );
  const row = result.rows[0];
  if (!row) throw new Error('Test event not found.');
  return { total: row.seats_total, available: row.seats_available };
}

export async function countBookings(eventId: string): Promise<number> {
  const result = await query<{ total: number }>(
    'SELECT count(*)::int AS total FROM bookings WHERE event_id = $1',
    [eventId],
  );
  return result.rows[0]?.total ?? 0;
}
