import { withTransaction } from '../../db/pool';
import { ApiError } from '../../utils/ApiError';
import type { EventDto, PaginationMeta } from '../../types/models';
import { toEventDto } from './event.mapper';
import {
  addSeatsForUpdate,
  createEvent,
  findEventById,
  findEventByIdForUpdate,
  getAdminStats,
  listUpcoming,
  searchEvents,
  softDeleteEvent,
  updateEvent,
  type AdminStats,
} from './event.repository';
import type {
  CreateEventInput,
  ListEventsQuery,
  SearchEventsQuery,
  UpdateEventInput,
} from './event.schemas';

export interface EventPageDto {
  events: EventDto[];
  meta: PaginationMeta;
}

function toMeta(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getUpcomingEvents(queryInput: ListEventsQuery): Promise<EventPageDto> {
  const page = await listUpcoming(queryInput);
  return {
    events: page.events.map((event) => toEventDto(event)),
    meta: toMeta(page.page, page.limit, page.total),
  };
}

export async function searchEventCatalogue(
  queryInput: SearchEventsQuery,
  isAdmin: boolean,
): Promise<EventPageDto> {
  if (queryInput.includePast && !isAdmin) {
    throw ApiError.forbidden('Only administrators can include past events.', 'ADMIN_ONLY');
  }

  const page = await searchEvents(queryInput);
  return {
    events: page.events.map((event) => toEventDto(event)),
    meta: toMeta(page.page, page.limit, page.total),
  };
}

export async function getEvent(id: string): Promise<EventDto> {
  const event = await findEventById(id);
  if (!event) throw ApiError.notFound('That event could not be found.', 'EVENT_NOT_FOUND');
  return toEventDto(event);
}

export async function createNewEvent(input: CreateEventInput, adminId: string): Promise<EventDto> {
  const event = await createEvent(input, adminId);
  return toEventDto(event);
}

export async function updateExistingEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
  const existing = await findEventById(id);
  if (!existing) throw ApiError.notFound('That event could not be found.', 'EVENT_NOT_FOUND');

  const updated = await updateEvent(id, input);
  if (!updated) throw ApiError.notFound('That event could not be found.', 'EVENT_NOT_FOUND');
  return toEventDto(updated);
}

export async function deleteExistingEvent(id: string): Promise<void> {
  const deleted = await softDeleteEvent(id);
  if (!deleted) throw ApiError.notFound('That event could not be found.', 'EVENT_NOT_FOUND');
}

export async function addEventSeats(id: string, seats: number): Promise<EventDto> {
  const event = await withTransaction(async (client) => {
    const locked = await findEventByIdForUpdate(client, id);
    if (!locked) throw ApiError.notFound('That event could not be found.', 'EVENT_NOT_FOUND');

    if (locked.seats_total + seats > 100_000) {
      throw ApiError.unprocessable(
        'An event cannot exceed 100000 total seats.',
        undefined,
        'SEAT_LIMIT',
      );
    }

    return addSeatsForUpdate(client, id, seats);
  });

  return toEventDto(event);
}

export async function getStats(): Promise<AdminStats> {
  return getAdminStats();
}
