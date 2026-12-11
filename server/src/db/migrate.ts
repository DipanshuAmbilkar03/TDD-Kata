import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { pool } from './pool';
import { logger } from '../lib/logger';

const MIGRATION_LOCK_ID = 7_420_117;

function resolveMigrationsDir(): string {
  const candidates = [
    path.resolve(__dirname, '../../migrations'),
    path.resolve(process.cwd(), 'migrations'),
    path.resolve(process.cwd(), 'server/migrations'),
  ];
  return candidates[0] as string;
}

export async function runMigrations(): Promise<void> {
  const migrationsDir = resolveMigrationsDir();
  const files = (await readdir(migrationsDir)).filter((file) => file.endsWith('.sql')).sort();

  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `);

    for (const file of files) {
      const applied = await client.query('SELECT 1 FROM schema_migrations WHERE id = $1', [file]);
      if (applied.rowCount) continue;

      const sql = await readFile(path.join(migrationsDir, file), 'utf8');
      logger.info({ migration: file }, 'Applying database migration');

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (id) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]).catch(() => undefined);
    client.release();
  }
}

if (require.main === module) {
  runMigrations()
    .then(async () => {
      logger.info('Database migrations are up to date');
      await pool.end();
    })
    .catch(async (error) => {
      logger.error({ err: error }, 'Database migration failed');
      await pool.end();
      process.exitCode = 1;
    });
}
