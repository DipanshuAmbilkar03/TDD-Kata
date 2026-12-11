import './env';
import { afterAll, beforeEach } from 'vitest';
import { resetDatabase } from './helpers/db';
import { pool } from '../src/db/pool';

beforeEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await pool.end();
});
