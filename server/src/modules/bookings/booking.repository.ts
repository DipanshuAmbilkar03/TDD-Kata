import type { PoolClient } from 'pg';
import { query } from '../../db/pool';
import type { BookingRecord, BookingWithEventRow, EventRecord } from '../../types/models';

const BOOKING_EVENT_COLUMNS = `
  b.id, b.booking_ref, b.user_id, b.event_id, b.tickets, b.total_price, b.status,
  b.booked_at, b.cancelled_at,
  e.event_code, e.name AS event_name, e.venue AS event_venue, e.category AS event_category,
  e.start_at AS event_start_at, e.ticket_price AS event_ticket_price, e.deleted_at AS event_deleted_at
`;

export interface BookingPage {
  bookings: BookingWithEventRow[];
  total: number;
  page: number;
  limit: number;
}

export async function findBookingsByUser(
  userId: string,
  page: number,
  limit: number,
): Promise<BookingPage> {
  const offset = (page - 1) * limit;

  const countResult = await query<{ total: number }>(
    'SELECT count(*)::int AS total FROM bookings WHERE user_id = $1',
    [userId],
  );

  const result = await query<BookingWithEventRow>(
    `SELECT ${BOOKING_EVENT_COLUMNS}
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.user_id = $1
     ORDER BY b.booked_at DESC, b.id DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset],
  );

  return {
    bookings: result.rows,
    total: countResult.rows[0]?.total ?? 0,
    page,
    limit,
  };
}

export async function findBookingWithEventForUpdate(
  client: PoolClient,
  bookingId: string,
): Promise<BookingWithEventRow | null> {
  const result = await client.query<BookingWithEventRow>(
    `SELECT ${BOOKING_EVENT_COLUMNS}
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.id = $1
     FOR UPDATE OF b, e`,
    [bookingId],
  );
  return result.rows[0] ?? null;
}

export async function insertBooking(
  client: PoolClient,
  input: {
    bookingRef: string;
    userId: string;
    eventId: string;
    tickets: number;
    totalPrice: number;
  },
): Promise<BookingRecord> {
  const result = await client.query<BookingRecord>(
    `INSERT INTO bookings (booking_ref, user_id, event_id, tickets, total_price)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [input.bookingRef, input.userId, input.eventId, input.tickets, input.totalPrice],
  );

  const booking = result.rows[0];
  if (!booking) throw new Error('Booking insert returned no row.');
  return booking;
}

export async function decrementSeats(
  client: PoolClient,
  eventId: string,
  tickets: number,
): Promise<void> {
  const result = await client.query(
    `UPDATE events
     SET seats_available = seats_available - $2, updated_at = now()
     WHERE id = $1 AND seats_available >= $2`,
    [eventId, tickets],
  );

  if (!result.rowCount) {
    throw new Error('Seat inventory changed during booking.');
  }
}

export async function markBookingCancelled(
  client: PoolClient,
  bookingId: string,
): Promise<BookingRecord> {
  const result = await client.query<BookingRecord>(
    `UPDATE bookings
     SET status = 'cancelled', cancelled_at = now()
     WHERE id = $1 AND status = 'confirmed'
     RETURNING *`,
    [bookingId],
  );

  const booking = result.rows[0];
  if (!booking) throw new Error('Booking could not be cancelled.');
  return booking;
}

export async function restoreSeats(
  client: PoolClient,
  eventId: string,
  tickets: number,
): Promise<void> {
  await client.query(
    `UPDATE events
     SET seats_available = LEAST(seats_total, seats_available + $2), updated_at = now()
     WHERE id = $1`,
    [eventId, tickets],
  );
}

export interface EventSummary {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: EventRecord['category'];
  start_at: Date;
  ticket_price: string;
  deleted_at: Date | null;
}

export function mergeBookingWithEvent(
  booking: BookingRecord,
  event: EventSummary,
): BookingWithEventRow {
  return {
    ...booking,
    event_code: event.event_code,
    event_name: event.name,
    event_venue: event.venue,
    event_category: event.category,
    event_start_at: event.start_at,
    event_ticket_price: event.ticket_price,
    event_deleted_at: event.deleted_at,
  };
}
