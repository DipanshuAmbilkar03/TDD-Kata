import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { parse } from '../../utils/parse';
import {
  createEventSchema,
  eventIdSchema,
  listEventsQuerySchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from './event.schemas';
import {
  createNewEvent,
  deleteExistingEvent,
  getEvent,
  getStats,
  getUpcomingEvents,
  searchEventCatalogue,
  updateExistingEvent,
} from './event.service';

export async function listEvents(req: Request, res: Response): Promise<void> {
  const input = parse(listEventsQuerySchema, req.query);
  const result = await getUpcomingEvents(input);
  res.status(200).json({ data: result.events, meta: result.meta });
}

export async function searchEvents(req: Request, res: Response): Promise<void> {
  const input = parse(searchEventsQuerySchema, req.query);
  const result = await searchEventCatalogue(input, req.user?.role === 'admin');
  res.status(200).json({ data: result.events, meta: result.meta });
}

export async function getEventById(req: Request, res: Response): Promise<void> {
  const id = parse(eventIdSchema, req.params.id);
  const event = await getEvent(id);
  res.status(200).json({ data: event });
}

export async function createEvent(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const input = parse(createEventSchema, req.body);
  const event = await createNewEvent(input, req.user.id);
  res.status(201).json({ data: event });
}

export async function updateEvent(req: Request, res: Response): Promise<void> {
  const id = parse(eventIdSchema, req.params.id);
  const input = parse(updateEventSchema, req.body);
  const event = await updateExistingEvent(id, input);
  res.status(200).json({ data: event });
}

export async function deleteEvent(req: Request, res: Response): Promise<void> {
  const id = parse(eventIdSchema, req.params.id);
  await deleteExistingEvent(id);
  res.status(204).end();
}

export async function adminStats(_req: Request, res: Response): Promise<void> {
  const stats = await getStats();
  res.status(200).json({ data: stats });
}
