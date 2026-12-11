import { query } from '../../db/pool';
import type { UserWithPasswordRow, UserRow } from './user.mapper';

const PUBLIC_COLUMNS = 'id, name, email, role, is_active, token_version, created_at';

export async function findUserById(id: string): Promise<UserRow | null> {
  const result = await query<UserRow>(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`, [id]);
  return result.rows[0] ?? null;
}

export async function findUserByEmail(email: string): Promise<UserWithPasswordRow | null> {
  const result = await query<UserWithPasswordRow>(
    `SELECT ${PUBLIC_COLUMNS}, password_hash, failed_login_attempts, locked_until
     FROM users WHERE lower(email) = lower($1)`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function updateLastLogin(userId: string): Promise<void> {
  await query(
    `UPDATE users
     SET failed_login_attempts = 0, locked_until = NULL, updated_at = now()
     WHERE id = $1`,
    [userId],
  );
}

export async function registerFailedLogin(userId: string): Promise<void> {
  await query(
    `UPDATE users
     SET failed_login_attempts = failed_login_attempts + 1,
         locked_until = CASE
           WHEN failed_login_attempts + 1 >= 5 THEN now() + interval '15 minutes'
           ELSE locked_until
         END,
         updated_at = now()
     WHERE id = $1`,
    [userId],
  );
}
