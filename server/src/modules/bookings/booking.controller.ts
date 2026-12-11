import type { Request, Response } from 'express';
import { ApiError } from '../../utils/ApiError';
import { parse } from '../../utils/parse';
import { eventIdSchema } from '../events/event.schemas';
import { addEventSeats } from '../events/event.service';
import {
  addSeatsSchema,
  bookTicketsSchema,
  bookingIdSchema,
  myBookingsQuerySchema,
} from './booking.schemas';
import { bookTickets, cancelBooking, getBookingsForUser } from './booking.service';

export async function bookEvent(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const eventId = parse(eventIdSchema, req.params.id);
  const input = parse(bookTicketsSchema, req.body);
  const booking = await bookTickets(eventId, req.user.id, input.tickets);
  res.status(201).json({ data: booking });
}

export async function addSeats(req: Request, res: Response): Promise<void> {
  const eventId = parse(eventIdSchema, req.params.id);
  const input = parse(addSeatsSchema, req.body);
  const event = await addEventSeats(eventId, input.seats);
  res.status(200).json({ data: event });
}

export async function myBookings(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const input = parse(myBookingsQuerySchema, req.query);
  const result = await getBookingsForUser(req.user.id, input.page, input.limit);
  res.status(200).json({ data: result.bookings, meta: result.meta });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  if (!req.user) throw ApiError.unauthorized();
  const bookingId = parse(bookingIdSchema, req.params.id);
  const booking = await cancelBooking(bookingId, req.user.id);
  res.status(200).json({ data: booking });
}
