import { ApiError } from '../../utils/ApiError';
import { query } from '../../db/pool';
import type { UserRow } from '../users/user.mapper';
import { toPublicUser } from '../users/user.mapper';
import { findUserByEmail, registerFailedLogin, updateLastLogin } from '../users/user.repository';
import { dummyPasswordHash, hashPassword, verifyPassword } from './password';
import type { LoginInput, RegisterInput } from './auth.schemas';

export async function registerUser(input: RegisterInput): Promise<UserRow> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw ApiError.conflict(
      'An account with that email already exists.',
      undefined,
      'EMAIL_IN_USE',
    );
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const result = await query<UserRow>(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       RETURNING id, name, email, role, is_active, token_version, created_at`,
      [input.name, input.email, passwordHash],
    );

    const user = result.rows[0];
    if (!user) throw new Error('User insert returned no row.');
    return user;
  } catch (error) {
    if ((error as { code?: string }).code === '23505') {
      throw ApiError.conflict(
        'An account with that email already exists.',
        undefined,
        'EMAIL_IN_USE',
      );
    }
    throw error;
  }
}

export async function loginUser(input: LoginInput): Promise<UserRow> {
  const user = await findUserByEmail(input.email);

  if (!user) {
    await verifyPassword(input.password, dummyPasswordHash);
    throw ApiError.unauthorized('Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  if (user.locked_until && user.locked_until.getTime() > Date.now()) {
    throw new ApiError(
      429,
      'ACCOUNT_LOCKED',
      'This account is temporarily locked after several failed attempts. Try again in 15 minutes.',
    );
  }

  if (!user.is_active) {
    throw ApiError.unauthorized('Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  const valid = await verifyPassword(input.password, user.password_hash);
  if (!valid) {
    await registerFailedLogin(user.id);
    throw ApiError.unauthorized('Email or password is incorrect.', 'INVALID_CREDENTIALS');
  }

  await updateLastLogin(user.id);
  return user;
}

export { toPublicUser };
