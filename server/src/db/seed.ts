import { env } from '../config/env';
import { logger } from '../lib/logger';
import { hashPassword } from '../modules/auth/password';
import { pool, withTransaction } from './pool';

interface SeedEvent {
  code: string;
  name: string;
  description: string;
  venue: string;
  category: string;
  daysFromNow: number;
  hourUtc: number;
  minuteUtc: number;
  price: number;
  seats: number;
}

const DEMO_EVENTS: SeedEvent[] = [
  {
    code: 'MER-101',
    name: 'Midnight at the Meridian',
    description:
      'An after-hours concert of brass, synths, and late-night strings in the Meridian Hall rotunda.',
    venue: 'Meridian Hall',
    category: 'concert',
    daysFromNow: 10,
    hourUtc: 14,
    minuteUtc: 0,
    price: 1200,
    seats: 240,
  },
  {
    code: 'TYP-202',
    name: 'Type & Pixel',
    description:
      'A one-day conference for people who care about interfaces, type, and the craft between them.',
    venue: 'Foundry Loft',
    category: 'conference',
    daysFromNow: 18,
    hourUtc: 13,
    minuteUtc: 30,
    price: 4500,
    seats: 160,
  },
  {
    code: 'LST-303',
    name: 'The Last Set',
    description:
      'A three-act play about the final night of a family-run jazz club, staged in the round.',
    venue: 'Orpheum Stage',
    category: 'theatre',
    daysFromNow: 25,
    hourUtc: 15,
    minuteUtc: 0,
    price: 850,
    seats: 120,
  },
  {
    code: 'CDR-404',
    name: 'City Derby: Night Fixture',
    description:
      'The cross-town rivals meet under the floodlights. Gates open an hour before the first whistle.',
    venue: 'Northstand Arena',
    category: 'sports',
    daysFromNow: 32,
    hourUtc: 13,
    minuteUtc: 45,
    price: 600,
    seats: 800,
  },
  {
    code: 'LTL-505',
    name: 'Laugh Track Live',
    description:
      'Five comics, one small room, no cameras. A late-night stand-up show that stays in the room.',
    venue: 'The Basement Room',
    category: 'comedy',
    daysFromNow: 40,
    hourUtc: 16,
    minuteUtc: 0,
    price: 499,
    seats: 90,
  },
  {
    code: 'SLF-606',
    name: 'Slow Forms',
    description:
      'A hands-on workshop on hand-building with local clay. Materials, tools, and a firing included.',
    venue: 'The Clay Shed',
    category: 'workshop',
    daysFromNow: 47,
    hourUtc: 10,
    minuteUtc: 0,
    price: 1500,
    seats: 24,
  },
];

function futureDate(daysFromNow: number, hourUtc: number, minuteUtc: number): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return date;
}

export async function runSeed(): Promise<void> {
  let adminId: string | null = null;
  const adminEmail = env.admin.email;
  const adminPassword = env.admin.password;
  const adminName = env.admin.name;

  if (adminEmail && adminPassword) {
    await withTransaction(async (client) => {
      const existing = await client.query<{ id: string }>(
        'SELECT id FROM users WHERE lower(email) = lower($1)',
        [adminEmail],
      );

      if (existing.rows[0]) {
        adminId = existing.rows[0].id;
        await client.query(
          `UPDATE users SET name = $2, role = 'admin', is_active = TRUE, updated_at = now()
           WHERE id = $1`,
          [adminId, adminName],
        );

        if (env.admin.resetPassword) {
          await client.query(
            `UPDATE users
             SET password_hash = $2, failed_login_attempts = 0, locked_until = NULL,
                 token_version = token_version + 1, updated_at = now()
             WHERE id = $1`,
            [adminId, await hashPassword(adminPassword)],
          );
          logger.warn('Admin password reset from environment');
        }
      } else {
        const passwordHash = await hashPassword(adminPassword);
        const inserted = await client.query<{ id: string }>(
          `INSERT INTO users (name, email, password_hash, role)
           VALUES ($1, $2, $3, 'admin')
           RETURNING id`,
          [adminName, adminEmail, passwordHash],
        );
        adminId = inserted.rows[0]?.id ?? null;
        logger.info({ email: adminEmail }, 'Bootstrap admin created');
      }
    });
  } else {
    logger.info('ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin bootstrap');
  }

  if (!env.seedDemo || !adminId) {
    logger.info('Demo catalogue seed is disabled or no admin is available');
    return;
  }

  let inserted = 0;
  for (const event of DEMO_EVENTS) {
    const result = await pool.query(
      `INSERT INTO events
         (event_code, name, description, venue, category, start_at, ticket_price, seats_total, seats_available, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9)
       ON CONFLICT DO NOTHING`,
      [
        event.code,
        event.name,
        event.description,
        event.venue,
        event.category,
        futureDate(event.daysFromNow, event.hourUtc, event.minuteUtc),
        event.price,
        event.seats,
        adminId,
      ],
    );
    inserted += result.rowCount ?? 0;
  }

  logger.info({ inserted, total: DEMO_EVENTS.length }, 'Demo event catalogue is ready');
}

if (require.main === module) {
  runSeed()
    .then(async () => {
      await pool.end();
    })
    .catch(async (error) => {
      logger.error({ err: error }, 'Database seed failed');
      await pool.end();
      process.exitCode = 1;
    });
}
