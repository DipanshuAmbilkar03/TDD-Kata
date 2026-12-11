import { api } from './app';
import { createUser, DEFAULT_PASSWORD, type TestUser } from './db';

export interface AuthenticatedUser extends TestUser {
  token: string;
}

export async function makeUser(
  options: Parameters<typeof createUser>[0] = {},
): Promise<AuthenticatedUser> {
  const user = await createUser({ ...options, role: 'user' });
  const login = await api.post('/api/auth/login').send({
    email: user.email,
    password: user.password,
  });

  if (login.status !== 200) {
    throw new Error(`Test user login failed: ${login.status} ${JSON.stringify(login.body)}`);
  }

  return { ...user, token: login.body.data.accessToken as string };
}

export async function makeAdmin(
  options: Parameters<typeof createUser>[0] = {},
): Promise<AuthenticatedUser> {
  const user = await createUser({
    email: 'admin@test.local',
    name: 'Test Admin',
    password: DEFAULT_PASSWORD,
    ...options,
    role: 'admin',
  });
  const login = await api.post('/api/auth/login').send({
    email: user.email,
    password: user.password,
  });

  if (login.status !== 200) {
    throw new Error(`Test admin login failed: ${login.status} ${JSON.stringify(login.body)}`);
  }

  return { ...user, token: login.body.data.accessToken as string };
}

export interface TestEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startAt: string;
  ticketPrice: number;
  seatsTotal: number;
  seatsAvailable: number;
}

export function futureIso(days = 7, hours = 19): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hours, 30, 0, 0);
  return date.toISOString();
}

export async function createEvent(
  adminToken: string,
  overrides: Record<string, unknown> = {},
): Promise<TestEvent> {
  const payload = {
    eventCode: 'EVT-101',
    name: 'A Test Event',
    description: 'A test event for the booking flow.',
    venue: 'Test Hall',
    category: 'concert',
    startAt: futureIso(),
    ticketPrice: 50,
    seatsTotal: 100,
    ...overrides,
  };

  const response = await api
    .post('/api/events')
    .set('Authorization', `Bearer ${adminToken}`)
    .send(payload);

  if (response.status !== 201) {
    throw new Error(
      `Test event creation failed: ${response.status} ${JSON.stringify(response.body)}`,
    );
  }

  return response.body.data as TestEvent;
}

interface BookResponseBody {
  data: { id: string; reference: string; status: string; canCancel: boolean };
  error: { code: string };
}

export async function book(
  token: string,
  eventId: string,
  tickets: number,
): Promise<{ status: number; body: BookResponseBody }> {
  const response = await api
    .post(`/api/events/${eventId}/book`)
    .set('Authorization', `Bearer ${token}`)
    .send({ tickets });

  return { status: response.status, body: response.body };
}
