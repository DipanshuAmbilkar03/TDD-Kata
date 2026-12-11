import { z } from 'zod';
import { EVENT_CATEGORIES } from '../../types/models';

const eventCode = z
  .string()
  .trim()
  .min(4, 'Event code must be at least 4 characters.')
  .max(24, 'Event code cannot be longer than 24 characters.')
  .transform((value) => value.toUpperCase())
  .pipe(z.string().regex(/^[A-Z0-9-]+$/, 'Use letters, numbers, and dashes only.'));

const price = z.coerce
  .number({ error: 'Enter a valid ticket price.' })
  .finite()
  .min(0, 'Ticket price cannot be negative.')
  .max(1_000_000, 'Ticket price is too high.')
  .refine((value) => Math.abs(Math.round(value * 100) - value * 100) < 1e-8, {
    message: 'Use at most two decimal places.',
  });

const startAt = z.coerce.date({ error: 'Enter a valid date and time.' });

export const createEventSchema = z.object({
  eventCode,
  name: z
    .string()
    .trim()
    .min(3, 'Event name must be at least 3 characters.')
    .max(160, 'Event name cannot be longer than 160 characters.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description cannot be longer than 2000 characters.')
    .optional()
    .default(''),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters.')
    .max(160, 'Venue cannot be longer than 160 characters.'),
  category: z.enum(EVENT_CATEGORIES, { error: 'Choose a valid category.' }),
  startAt,
  ticketPrice: price,
  seatsTotal: z.coerce
    .number({ error: 'Enter a valid seat count.' })
    .int('Seats must be a whole number.')
    .min(1, 'An event needs at least one seat.')
    .max(100_000, 'That many seats are not supported.'),
});

export const updateEventSchema = z
  .object({
    eventCode: eventCode.optional(),
    name: z.string().trim().min(3).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    venue: z.string().trim().min(2).max(160).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    startAt: startAt.optional(),
    ticketPrice: price.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Provide at least one field to update.',
  });

export const eventIdSchema = z.string().uuid('That event identifier is not valid.');

export const listEventsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'newest']).default('date_asc'),
});

const optionalDateQuery = z.preprocess(
  (value) => {
    if (value === '' || value === undefined || value === null) return undefined;
    return value;
  },
  z.coerce.date({ error: 'Use a valid ISO date.' }).optional(),
);

const optionalNumberQuery = z.preprocess(
  (value) => {
    if (value === '' || value === undefined || value === null) return undefined;
    return value;
  },
  z.coerce.number({ error: 'Use a valid number.' }).finite().optional(),
);

const booleanQuery = z.preprocess((value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value === 'true' || value === '1';
  return false;
}, z.boolean());

export const searchEventsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    name: z.string().trim().max(160).optional(),
    venue: z.string().trim().max(160).optional(),
    category: z.enum(EVENT_CATEGORIES).optional(),
    from: optionalDateQuery,
    to: optionalDateQuery,
    minPrice: optionalNumberQuery,
    maxPrice: optionalNumberQuery,
    includePast: booleanQuery.default(false),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
    sort: z
      .enum(['date_asc', 'date_desc', 'price_asc', 'price_desc', 'newest'])
      .default('date_asc'),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: 'The start of the date range must be before the end.',
    path: ['from'],
  })
  .refine(
    (query) =>
      query.minPrice === undefined ||
      query.maxPrice === undefined ||
      query.minPrice <= query.maxPrice,
    {
      message: 'Minimum price cannot be greater than maximum price.',
      path: ['minPrice'],
    },
  );

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
