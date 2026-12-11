import type { EventDto, EventRecord } from '../../types/models';

export function toEventDto(row: EventRecord, now = new Date()): EventDto {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    description: row.description,
    venue: row.venue,
    category: row.category,
    startAt: row.start_at.toISOString(),
    ticketPrice: Number(row.ticket_price),
    seatsTotal: row.seats_total,
    seatsAvailable: row.seats_available,
    hasStarted: row.start_at.getTime() <= now.getTime(),
    isSoldOut: row.seats_available <= 0,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
