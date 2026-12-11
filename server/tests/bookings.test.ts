import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { api } from './helpers/app';
import { countBookings, getSeatCount, setEventStartAt } from './helpers/db';
import { book, createEvent, makeAdmin, makeUser } from './helpers/factories';

describe('POST /api/events/:id/book', () => {
  it('books tickets, snapshots the price, and decreases available seats', async () => {
    const admin = await makeAdmin();
    const user = await makeUser({ email: 'booker@test.local' });
    const event = await createEvent(admin.token, {
      eventCode: 'BKG-001',
      ticketPrice: 42.5,
      seatsTotal: 10,
    });

    const response = await api
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      tickets: 2,
      totalPrice: 85,
      status: 'confirmed',
      canCancel: true,
    });
    expect(response.body.data.reference).toMatch(/^AO-[A-F0-9]{10}$/);
    expect(response.body.data.event.id).toBe(event.id);

    const seats = await getSeatCount(event.id);
    expect(seats.available).toBe(8);

    const mine = await api.get('/api/bookings/me').set('Authorization', `Bearer ${user.token}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);
    expect(mine.body.data[0].reference).toBe(response.body.data.reference);
  });

  it('rejects invalid ticket counts without changing inventory', async () => {
    const admin = await makeAdmin();
    const user = await makeUser();
    const event = await createEvent(admin.token, { eventCode: 'INV-001', seatsTotal: 5 });

    for (const tickets of [0, -1, 1.5, 'not-a-number']) {
      const response = await api
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${user.token}`)
        .send({ tickets });

      expect(response.status).toBe(400);
    }

    const tooMany = await book(user.token, event.id, 6);
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error.code).toBe('NOT_ENOUGH_SEATS');

    const seats = await getSeatCount(event.id);
    expect(seats.available).toBe(5);
    expect(await countBookings(event.id)).toBe(0);
  });

  it('rejects bookings for events that have already started', async () => {
    const admin = await makeAdmin();
    const user = await makeUser();
    const event = await createEvent(admin.token, {
      eventCode: 'PST-001',
      startAt: new Date(Date.now() - 3_600_000).toISOString(),
    });

    const response = await book(user.token, event.id, 1);
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('EVENT_STARTED');
    expect((await getSeatCount(event.id)).available).toBe(100);
  });

  it('rejects non-existent events and unauthenticated requests', async () => {
    const user = await makeUser();

    const missing = await book(user.token, randomUUID(), 1);
    expect(missing.status).toBe(404);

    const anonymous = await api.post('/api/events/00000000-0000-0000-0000-000000000000/book').send({
      tickets: 1,
    });
    expect(anonymous.status).toBe(401);
  });

  it('prevents overselling when two people race for the last seat', async () => {
    const admin = await makeAdmin();
    const first = await makeUser({ email: 'first@test.local' });
    const second = await makeUser({ email: 'second@test.local' });
    const event = await createEvent(admin.token, {
      eventCode: 'RACE-001',
      seatsTotal: 1,
    });

    const [a, b] = await Promise.all([
      book(first.token, event.id, 1),
      book(second.token, event.id, 1),
    ]);

    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect((await getSeatCount(event.id)).available).toBe(0);
    expect(await countBookings(event.id)).toBe(1);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking, restores its seats, and refuses a double cancel', async () => {
    const admin = await makeAdmin();
    const user = await makeUser();
    const event = await createEvent(admin.token, { eventCode: 'CAN-001', seatsTotal: 20 });
    const booking = await book(user.token, event.id, 3);
    const bookingId = booking.body.data.id as string;

    expect((await getSeatCount(event.id)).available).toBe(17);

    const cancelled = await api
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);

    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('cancelled');
    expect(cancelled.body.data.canCancel).toBe(false);
    expect((await getSeatCount(event.id)).available).toBe(20);

    const again = await api
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('ALREADY_CANCELLED');
  });

  it('forbids cancelling someone else’s booking', async () => {
    const admin = await makeAdmin();
    const owner = await makeUser({ email: 'owner@test.local' });
    const stranger = await makeUser({ email: 'stranger@test.local' });
    const event = await createEvent(admin.token, { eventCode: 'OWN-001' });
    const booking = await book(owner.token, event.id, 2);

    const response = await api
      .post(`/api/bookings/${booking.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${stranger.token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('BOOKING_OWNER_ONLY');
    expect((await getSeatCount(event.id)).available).toBe(98);
  });

  it('does not allow cancellation after the event has started', async () => {
    const admin = await makeAdmin();
    const user = await makeUser();
    const event = await createEvent(admin.token, { eventCode: 'LATE-001' });
    const booking = await book(user.token, event.id, 1);

    await setEventStartAt(event.id, new Date(Date.now() - 60_000));

    const response = await api
      .post(`/api/bookings/${booking.body.data.id}/cancel`)
      .set('Authorization', `Bearer ${user.token}`);

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('EVENT_STARTED');
    expect((await getSeatCount(event.id)).available).toBe(99);
  });

  it('shows only the signed-in user’s bookings', async () => {
    const admin = await makeAdmin();
    const one = await makeUser({ email: 'one@test.local' });
    const two = await makeUser({ email: 'two@test.local' });
    const event = await createEvent(admin.token, { eventCode: 'MINE-001' });
    await book(one.token, event.id, 1);

    const twoBookings = await api
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${two.token}`);

    expect(twoBookings.status).toBe(200);
    expect(twoBookings.body.data).toHaveLength(0);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('lets an admin add seats to an existing event', async () => {
    const admin = await makeAdmin();
    const user = await makeUser();
    const event = await createEvent(admin.token, { eventCode: 'ADD-001', seatsTotal: 100 });
    await book(user.token, event.id, 2);

    const response = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 10 });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ seatsTotal: 110, seatsAvailable: 108 });
  });

  it('forbids non-admins and rejects invalid seat counts', async () => {
    const admin = await makeAdmin();
    const user = await makeUser();
    const event = await createEvent(admin.token, { eventCode: 'ADD-002' });

    const forbidden = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ seats: 5 });
    expect(forbidden.status).toBe(403);

    const invalid = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 0 });
    expect(invalid.status).toBe(400);
  });

  it('enforces the upper seat capacity', async () => {
    const admin = await makeAdmin();
    const event = await createEvent(admin.token, {
      eventCode: 'ADD-003',
      seatsTotal: 100_000,
    });

    const response = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ seats: 1 });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('SEAT_LIMIT');
  });
});
