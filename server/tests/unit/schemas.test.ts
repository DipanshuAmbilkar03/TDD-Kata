import { describe, expect, it } from 'vitest';
import {
  createEventSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../../src/modules/events/event.schemas';
import { bookTicketsSchema } from '../../src/modules/bookings/booking.schemas';
import { futureIso } from '../helpers/factories';

const validEvent = {
  eventCode: 'show-01',
  name: 'A Show',
  venue: 'A Venue',
  category: 'concert',
  startAt: futureIso(),
  ticketPrice: 25.5,
  seatsTotal: 10,
};

describe('event validation', () => {
  it('normalizes event codes and parses ISO dates', () => {
    const parsed = createEventSchema.parse({ ...validEvent, description: 'Nice.' });
    expect(parsed.eventCode).toBe('SHOW-01');
    expect(parsed.startAt).toBeInstanceOf(Date);
  });

  it('requires a real change and safe money values', () => {
    expect(updateEventSchema.safeParse({}).success).toBe(false);
    expect(updateEventSchema.safeParse({ ticketPrice: 25.555 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validEvent, seatsTotal: 2.5 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...validEvent, eventCode: 'bad code' }).success).toBe(
      false,
    );
  });

  it('parses search flags without treating "false" as true', () => {
    const defaults = searchEventsQuerySchema.parse({});
    expect(defaults.includePast).toBe(false);

    const falseFlag = searchEventsQuerySchema.parse({ includePast: 'false' });
    expect(falseFlag.includePast).toBe(false);

    const trueFlag = searchEventsQuerySchema.parse({ includePast: 'true' });
    expect(trueFlag.includePast).toBe(true);
  });

  it('treats blank optional filters as absent', () => {
    const parsed = searchEventsQuerySchema.parse({ from: '', to: '', minPrice: '', maxPrice: '' });
    expect(parsed.from).toBeUndefined();
    expect(parsed.to).toBeUndefined();
    expect(parsed.minPrice).toBeUndefined();
    expect(parsed.maxPrice).toBeUndefined();
  });

  it('rejects inverted ranges', () => {
    expect(
      searchEventsQuerySchema.safeParse({
        from: futureIso(20),
        to: futureIso(1),
      }).success,
    ).toBe(false);
    expect(
      searchEventsQuerySchema.safeParse({
        minPrice: 100,
        maxPrice: 10,
      }).success,
    ).toBe(false);
  });
});

describe('booking validation', () => {
  it('accepts whole ticket counts only', () => {
    expect(bookTicketsSchema.parse({ tickets: '2' }).tickets).toBe(2);
    expect(bookTicketsSchema.safeParse({ tickets: 1.5 }).success).toBe(false);
    expect(bookTicketsSchema.safeParse({ tickets: 0 }).success).toBe(false);
  });
});
