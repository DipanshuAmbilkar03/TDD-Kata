import type { PublicUser, UserRole } from '../../types/models';

export interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  token_version: number;
  created_at: Date;
}

export interface UserWithPasswordRow extends UserRow {
  password_hash: string;
  failed_login_attempts: number;
  locked_until: Date | null;
}

export function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at.toISOString(),
  };
}
