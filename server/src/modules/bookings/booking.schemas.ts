import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.coerce
    .number({ error: 'Enter a valid number of tickets.' })
    .int('Tickets must be a whole number.')
    .min(1, 'Book at least one ticket.')
    .max(100_000, 'That many tickets are not supported.'),
});

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number({ error: 'Enter a valid number of seats.' })
    .int('Seats must be a whole number.')
    .min(1, 'Add at least one seat.')
    .max(50_000, 'You can add at most 50000 seats at a time.'),
});

export const bookingIdSchema = z.string().uuid('That booking identifier is not valid.');

export const myBookingsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
