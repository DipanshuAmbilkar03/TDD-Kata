import type { PoolClient } from 'pg';
import { query } from '../../db/pool';
import type { EventRecord, EventCategory } from '../../types/models';
import { escapeLike } from '../../utils/like';
import type {
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from './event.schemas';

interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: EventCategory;
  from?: Date;
  to?: Date;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
  page: number;
  limit: number;
  sort: string;
}

export interface EventPage {
  events: EventRecord[];
  total: number;
  page: number;
  limit: number;
}

const SORT_SQL: Record<string, string> = {
  date_asc: 'start_at ASC, id ASC',
  date_desc: 'start_at DESC, id DESC',
  price_asc: 'ticket_price ASC, start_at ASC',
  price_desc: 'ticket_price DESC, start_at ASC',
  newest: 'created_at DESC, id DESC',
};

function buildSearchWhere(filters: EventSearchFilters): { where: string; params: unknown[] } {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];

  if (!filters.includePast) {
    conditions.push('start_at > now()');
  }
  if (filters.q) {
    params.push(`%${escapeLike(filters.q)}%`);
    const index = params.length;
    conditions.push(
      `(name ILIKE $${index} ESCAPE '\\' OR venue ILIKE $${index} ESCAPE '\\' OR event_code ILIKE $${index} ESCAPE '\\')`,
    );
  }
  if (filters.name) {
    params.push(`%${escapeLike(filters.name)}%`);
    conditions.push(`name ILIKE $${params.length} ESCAPE '\\'`);
  }
  if (filters.venue) {
    params.push(`%${escapeLike(filters.venue)}%`);
    conditions.push(`venue ILIKE $${params.length} ESCAPE '\\'`);
  }
  if (filters.category) {
    params.push(filters.category);
    conditions.push(`category = $${params.length}`);
  }
  if (filters.from) {
    params.push(filters.from);
    conditions.push(`start_at >= $${params.length}`);
  }
  if (filters.to) {
    params.push(filters.to);
    conditions.push(`start_at <= $${params.length}`);
  }
  if (filters.minPrice !== undefined) {
    params.push(filters.minPrice);
    conditions.push(`ticket_price >= $${params.length}`);
  }
  if (filters.maxPrice !== undefined) {
    params.push(filters.maxPrice);
    conditions.push(`ticket_price <= $${params.length}`);
  }

  return { where: conditions.join(' AND '), params };
}

async function selectPage(filters: EventSearchFilters): Promise<EventPage> {
  const { where, params } = buildSearchWhere(filters);
  const countParams = [...params];
  const offset = (filters.page - 1) * filters.limit;
  const orderBy = SORT_SQL[filters.sort] ?? SORT_SQL.date_asc;

  const countResult = await query<{ total: number }>(
    `SELECT count(*)::int AS total FROM events WHERE ${where}`,
    countParams,
  );
  const total = countResult.rows[0]?.total ?? 0;

  const dataParams = [...params, filters.limit, offset];
  const dataResult = await query<EventRecord>(
    `SELECT * FROM events
     WHERE ${where}
     ORDER BY ${orderBy}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  );

  return { events: dataResult.rows, total, page: filters.page, limit: filters.limit };
}

export async function listUpcoming(queryInput: ListEventsQuery): Promise<EventPage> {
  return selectPage({
    page: queryInput.page,
    limit: queryInput.limit,
    sort: queryInput.sort,
    includePast: false,
  });
}

export async function searchEvents(queryInput: SearchEventsQuery): Promise<EventPage> {
  return selectPage({
    q: queryInput.q,
    name: queryInput.name,
    venue: queryInput.venue,
    category: queryInput.category,
    from: queryInput.from,
    to: queryInput.to,
    minPrice: queryInput.minPrice,
    maxPrice: queryInput.maxPrice,
    includePast: queryInput.includePast,
    page: queryInput.page,
    limit: queryInput.limit,
    sort: queryInput.sort,
  });
}

export async function findEventById(id: string): Promise<EventRecord | null> {
  const result = await query<EventRecord>(
    'SELECT * FROM events WHERE id = $1 AND deleted_at IS NULL',
    [id],
  );
  return result.rows[0] ?? null;
}

export async function findEventByIdForUpdate(
  client: PoolClient,
  id: string,
): Promise<EventRecord | null> {
  const result = await client.query<EventRecord>(
    'SELECT * FROM events WHERE id = $1 AND deleted_at IS NULL FOR UPDATE',
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createEvent(
  input: CreateEventInput,
  createdBy: string,
): Promise<EventRecord> {
  const result = await query<EventRecord>(
    `INSERT INTO events
       (event_code, name, description, venue, category, start_at, ticket_price, seats_total, seats_available, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8, $9)
     RETURNING *`,
    [
      input.eventCode,
      input.name,
      input.description ?? '',
      input.venue,
      input.category,
      input.startAt,
      input.ticketPrice,
      input.seatsTotal,
      createdBy,
    ],
  );

  const event = result.rows[0];
  if (!event) throw new Error('Event insert returned no row.');
  return event;
}

export async function updateEvent(
  id: string,
  input: UpdateEventInput,
): Promise<EventRecord | null> {
  const fields: string[] = [];
  const params: unknown[] = [];

  const add = (column: string, value: unknown) => {
    params.push(value);
    fields.push(`${column} = $${params.length}`);
  };

  if (input.eventCode !== undefined) add('event_code', input.eventCode);
  if (input.name !== undefined) add('name', input.name);
  if (input.description !== undefined) add('description', input.description);
  if (input.venue !== undefined) add('venue', input.venue);
  if (input.category !== undefined) add('category', input.category);
  if (input.startAt !== undefined) add('start_at', input.startAt);
  if (input.ticketPrice !== undefined) add('ticket_price', input.ticketPrice);

  if (fields.length === 0) return findEventById(id);

  params.push(id);
  const result = await query<EventRecord>(
    `UPDATE events SET ${fields.join(', ')}, updated_at = now()
     WHERE id = $${params.length} AND deleted_at IS NULL
     RETURNING *`,
    params,
  );
  return result.rows[0] ?? null;
}

export async function softDeleteEvent(id: string): Promise<boolean> {
  const result = await query(
    `UPDATE events SET deleted_at = now(), updated_at = now()
     WHERE id = $1 AND deleted_at IS NULL`,
    [id],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function addSeatsForUpdate(
  client: PoolClient,
  id: string,
  seats: number,
): Promise<EventRecord> {
  const result = await client.query<EventRecord>(
    `UPDATE events
     SET seats_total = seats_total + $2,
         seats_available = seats_available + $2,
         updated_at = now()
     WHERE id = $1
     RETURNING *`,
    [id, seats],
  );

  const updated = result.rows[0];
  if (!updated) throw new Error('Event update returned no row.');
  return updated;
}

export interface AdminStats {
  upcomingEvents: number;
  totalEvents: number;
  confirmedBookings: number;
  ticketsSold: number;
  revenue: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const result = await query<{
    upcoming_events: number;
    total_events: number;
    confirmed_bookings: number;
    tickets_sold: number;
    revenue: string;
  }>(`
    SELECT
      (SELECT count(*)::int FROM events WHERE deleted_at IS NULL AND start_at > now()) AS upcoming_events,
      (SELECT count(*)::int FROM events WHERE deleted_at IS NULL) AS total_events,
      (SELECT count(*)::int FROM bookings WHERE status = 'confirmed') AS confirmed_bookings,
      (SELECT COALESCE(sum(tickets), 0)::int FROM bookings WHERE status = 'confirmed') AS tickets_sold,
      (SELECT COALESCE(sum(total_price), 0)::text FROM bookings WHERE status = 'confirmed') AS revenue
  `);

  const row = result.rows[0];
  return {
    upcomingEvents: row?.upcoming_events ?? 0,
    totalEvents: row?.total_events ?? 0,
    confirmedBookings: row?.confirmed_bookings ?? 0,
    ticketsSold: row?.tickets_sold ?? 0,
    revenue: Number(row?.revenue ?? 0),
  };
}
