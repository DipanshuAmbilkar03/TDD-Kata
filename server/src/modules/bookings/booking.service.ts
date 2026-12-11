import { randomBytes } from 'node:crypto';
import { withTransaction } from '../../db/pool';
import { ApiError } from '../../utils/ApiError';
import { calculateTotal } from '../../utils/pricing';
import { findEventByIdForUpdate } from '../events/event.repository';
import type { BookingDto, PaginationMeta } from '../../types/models';
import { toBookingDto } from './booking.mapper';
import {
  decrementSeats,
  findBookingWithEventForUpdate,
  findBookingsByUser,
  insertBooking,
  markBookingCancelled,
  mergeBookingWithEvent,
  restoreSeats,
} from './booking.repository';

function newBookingReference(): string {
  return `AO-${randomBytes(5).toString('hex').toUpperCase()}`;
}

export async function bookTickets(
  eventId: string,
  userId: string,
  tickets: number,
): Promise<BookingDto> {
  return withTransaction(async (client) => {
    const event = await findEventByIdForUpdate(client, eventId);
    if (!event) throw ApiError.notFound('That event could not be found.', 'EVENT_NOT_FOUND');

    if (event.start_at.getTime() <= Date.now()) {
      throw ApiError.unprocessable('This event has already started.', undefined, 'EVENT_STARTED');
    }

    if (event.seats_available < tickets) {
      throw ApiError.conflict(
        `Only ${event.seats_available} ${event.seats_available === 1 ? 'seat is' : 'seats are'} available for this event.`,
        { requested: tickets, available: event.seats_available },
        'NOT_ENOUGH_SEATS',
      );
    }

    const totalPrice = calculateTotal(Number(event.ticket_price), tickets);
    const booking = await insertBooking(client, {
      bookingRef: newBookingReference(),
      userId,
      eventId,
      tickets,
      totalPrice,
    });

    await decrementSeats(client, eventId, tickets);

    return toBookingDto(mergeBookingWithEvent(booking, event));
  });
}

export interface BookingPageDto {
  bookings: BookingDto[];
  meta: PaginationMeta;
}

export async function getBookingsForUser(
  userId: string,
  page: number,
  limit: number,
): Promise<BookingPageDto> {
  const result = await findBookingsByUser(userId, page, limit);
  return {
    bookings: result.bookings.map((booking) => toBookingDto(booking)),
    meta: {
      page: result.page,
      limit: result.limit,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / result.limit)),
    },
  };
}

export async function cancelBooking(bookingId: string, userId: string): Promise<BookingDto> {
  return withTransaction(async (client) => {
    const booking = await findBookingWithEventForUpdate(client, bookingId);
    if (!booking) throw ApiError.notFound('That booking could not be found.', 'BOOKING_NOT_FOUND');

    if (booking.user_id !== userId) {
      throw ApiError.forbidden('You can only cancel your own bookings.', 'BOOKING_OWNER_ONLY');
    }

    if (booking.status === 'cancelled') {
      throw ApiError.conflict(
        'This booking has already been cancelled.',
        undefined,
        'ALREADY_CANCELLED',
      );
    }

    if (booking.event_start_at.getTime() <= Date.now()) {
      throw ApiError.unprocessable(
        'This event has already started, so the booking can no longer be cancelled.',
        undefined,
        'EVENT_STARTED',
      );
    }

    const cancelled = await markBookingCancelled(client, bookingId);
    await restoreSeats(client, booking.event_id, booking.tickets);

    return toBookingDto(
      mergeBookingWithEvent(cancelled, {
        id: booking.event_id,
        event_code: booking.event_code,
        name: booking.event_name,
        venue: booking.event_venue,
        category: booking.event_category,
        start_at: booking.event_start_at,
        ticket_price: booking.event_ticket_price,
        deleted_at: booking.event_deleted_at,
      }),
    );
  });
}
