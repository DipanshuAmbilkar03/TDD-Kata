import bcrypt from 'bcryptjs';
import { env } from '../../config/env';

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.bcryptRounds);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Used for constant-ish time responses when an account does not exist.
export const dummyPasswordHash = bcrypt.hashSync('admit-one-dummy-password-42', env.bcryptRounds);
