import type { BookingDto, BookingWithEventRow } from '../../types/models';

export function toBookingDto(row: BookingWithEventRow, now = new Date()): BookingDto {
  const hasStarted = row.event_start_at.getTime() <= now.getTime();

  return {
    id: row.id,
    reference: row.booking_ref,
    tickets: row.tickets,
    totalPrice: Number(row.total_price),
    status: row.status,
    bookedAt: row.booked_at.toISOString(),
    cancelledAt: row.cancelled_at ? row.cancelled_at.toISOString() : null,
    canCancel: row.status === 'confirmed' && !hasStarted,
    event: {
      id: row.event_id,
      eventCode: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      startAt: row.event_start_at.toISOString(),
      ticketPrice: Number(row.event_ticket_price),
      hasStarted,
    },
  };
}
