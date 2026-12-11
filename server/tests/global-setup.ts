import './env';

export default async function globalSetup(): Promise<void> {
  const databaseUrl = new URL(process.env.DATABASE_URL as string);
  const databaseName = databaseUrl.pathname.replace(/^\//, '');

  if (!databaseName.endsWith('_test')) {
    throw new Error(
      `Refusing to run destructive test setup against database "${databaseName}". ` +
        'TEST_DATABASE_URL must point at a database ending in _test.',
    );
  }

  const { pool } = await import('../src/db/pool');
  const { runMigrations } = await import('../src/db/migrate');

  await pool.query('DROP SCHEMA IF EXISTS public CASCADE');
  await pool.query('CREATE SCHEMA public');
  await runMigrations();
  await pool.end();
}
