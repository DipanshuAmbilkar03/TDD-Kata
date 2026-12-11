import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { api } from './helpers/app';
import { makeAdmin, makeUser, createEvent, futureIso } from './helpers/factories';

async function adminFixture() {
  return makeAdmin();
}

describe('POST /api/events', () => {
  it('lets an admin create an event and normalizes the event code', async () => {
    const admin = await adminFixture();
    const response = await api
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'gig-01',
        name: 'A Night of Low Light',
        description: 'An intimate show.',
        venue: 'The Attic',
        category: 'concert',
        startAt: futureIso(12),
        ticketPrice: 42.5,
        seatsTotal: 120,
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      eventCode: 'GIG-01',
      name: 'A Night of Low Light',
      venue: 'The Attic',
      category: 'concert',
      ticketPrice: 42.5,
      seatsTotal: 120,
      seatsAvailable: 120,
      isSoldOut: false,
      hasStarted: false,
    });
    expect(response.body.data.id).toEqual(expect.any(String));
  });

  it('rejects duplicate event codes case-insensitively', async () => {
    const admin = await adminFixture();
    await createEvent(admin.token, { eventCode: 'DUP-100' });

    const duplicate = await api
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'dup-100',
        name: 'Another Event',
        venue: 'Elsewhere',
        category: 'comedy',
        startAt: futureIso(3),
        ticketPrice: 25,
        seatsTotal: 20,
      });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('requires authentication and the admin role', async () => {
    const user = await makeUser();

    const anonymous = await api.post('/api/events').send({});
    expect(anonymous.status).toBe(401);

    const forbidden = await api
      .post('/api/events')
      .set('Authorization', `Bearer ${user.token}`)
      .send({});
    expect(forbidden.status).toBe(403);
  });

  it('rejects invalid event data with clear field errors', async () => {
    const admin = await adminFixture();
    const response = await api
      .post('/api/events')
      .set('Authorization', `Bearer ${admin.token}`)
      .send({
        eventCode: 'bad code',
        name: 'No',
        venue: 'X',
        category: 'karaoke',
        startAt: 'not-a-date',
        ticketPrice: -4,
        seatsTotal: 0,
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.fields.length).toBeGreaterThanOrEqual(4);
  });
});

describe('public event discovery', () => {
  it('lists only upcoming events and paginates the result', async () => {
    const admin = await adminFixture();
    const future = await createEvent(admin.token, {
      eventCode: 'FUT-001',
      name: 'Future Event',
      startAt: futureIso(9),
    });
    await createEvent(admin.token, {
      eventCode: 'PST-001',
      name: 'Past Event',
      startAt: new Date(Date.now() - 86_400_000).toISOString(),
    });

    const response = await api.get('/api/events?limit=1&page=1');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].id).toBe(future.id);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 1, total: 1, totalPages: 1 });

    const emptyPage = await api.get('/api/events?limit=1&page=2');
    expect(emptyPage.body.data).toHaveLength(0);
  });

  it('returns a public event by id and hides deleted events', async () => {
    const admin = await adminFixture();
    const event = await createEvent(admin.token, { eventCode: 'ONE-001' });

    const found = await api.get(`/api/events/${event.id}`);
    expect(found.status).toBe(200);
    expect(found.body.data.id).toBe(event.id);

    const removed = await api
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(removed.status).toBe(204);

    const hidden = await api.get(`/api/events/${event.id}`);
    expect(hidden.status).toBe(404);
  });
});

describe('GET /api/events/search', () => {
  it('filters by name, venue, category, date range, and price range', async () => {
    const admin = await adminFixture();
    const target = await createEvent(admin.token, {
      eventCode: 'SEA-001',
      name: 'Midnight Jazz',
      venue: 'Blue Room',
      category: 'concert',
      startAt: futureIso(10),
      ticketPrice: 55,
    });
    await createEvent(admin.token, {
      eventCode: 'SEA-002',
      name: 'Morning Talks',
      venue: 'Conference Centre',
      category: 'conference',
      startAt: futureIso(25),
      ticketPrice: 150,
    });

    const from = new Date(Date.now() + 5 * 86_400_000).toISOString();
    const to = new Date(Date.now() + 15 * 86_400_000).toISOString();

    const combined = await api.get('/api/events/search').query({
      q: 'jazz',
      venue: 'Blue',
      category: 'concert',
      from,
      to,
      minPrice: 40,
      maxPrice: 60,
    });

    expect(combined.status).toBe(200);
    expect(combined.body.data).toHaveLength(1);
    expect(combined.body.data[0].id).toBe(target.id);

    const byName = await api.get('/api/events/search').query({ name: 'Morning' });
    expect(byName.body.data).toHaveLength(1);
    expect(byName.body.data[0].eventCode).toBe('SEA-002');

    const byPrice = await api.get('/api/events/search').query({ minPrice: 100 });
    expect(byPrice.body.data).toHaveLength(1);
    expect(byPrice.body.data[0].eventCode).toBe('SEA-002');

    const sorted = await api.get('/api/events/search').query({ sort: 'price_desc' });
    expect(sorted.body.data.map((event: { eventCode: string }) => event.eventCode)).toEqual([
      'SEA-002',
      'SEA-001',
    ]);
  });

  it('requires an admin to include past events', async () => {
    const admin = await adminFixture();
    const user = await makeUser();
    await createEvent(admin.token, {
      eventCode: 'PST-777',
      name: 'Archive Night',
      startAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    });

    const publicSearch = await api.get('/api/events/search');
    expect(publicSearch.body.data).toHaveLength(0);

    const forbidden = await api
      .get('/api/events/search?includePast=true')
      .set('Authorization', `Bearer ${user.token}`);
    expect(forbidden.status).toBe(403);

    const adminSearch = await api
      .get('/api/events/search?includePast=true')
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminSearch.status).toBe(200);
    expect(adminSearch.body.data).toHaveLength(1);
    expect(adminSearch.body.data[0].eventCode).toBe('PST-777');
  });

  it('rejects an inverted date or price range', async () => {
    const dateRange = await api
      .get('/api/events/search')
      .query({ from: futureIso(20), to: futureIso(5) });
    expect(dateRange.status).toBe(400);

    const priceRange = await api.get('/api/events/search').query({ minPrice: 100, maxPrice: 10 });
    expect(priceRange.status).toBe(400);
  });

  it('is safe against SQL injection input', async () => {
    const response = await api
      .get('/api/events/search')
      .query({ q: "' OR 1=1; DROP TABLE events; --" });
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);

    const stillThere = await api.get('/api/events');
    expect(stillThere.status).toBe(200);
  });
});

describe('PUT and DELETE /api/events/:id', () => {
  it('updates event details and reports code conflicts', async () => {
    const admin = await adminFixture();
    const first = await createEvent(admin.token, { eventCode: 'UPD-001' });
    const second = await createEvent(admin.token, {
      eventCode: 'UPD-002',
      name: 'Second Event',
    });

    const updated = await api
      .put(`/api/events/${first.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Renamed Event', ticketPrice: 75.5 });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({ name: 'Renamed Event', ticketPrice: 75.5 });

    const conflict = await api
      .put(`/api/events/${first.id}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ eventCode: second.eventCode });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('returns 404 for unknown event ids', async () => {
    const admin = await adminFixture();
    const response = await api
      .put(`/api/events/${randomUUID()}`)
      .set('Authorization', `Bearer ${admin.token}`)
      .send({ name: 'Nothing Here' });
    expect(response.status).toBe(404);
  });

  it('soft deletes an event and removes it from listings', async () => {
    const admin = await adminFixture();
    const event = await createEvent(admin.token, { eventCode: 'DEL-001' });

    const deleted = await api
      .delete(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(deleted.status).toBe(204);

    const listing = await api.get('/api/events/search');
    expect(listing.body.data).toHaveLength(0);
  });
});
