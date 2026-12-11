# Admit One

**Event ticket booking, without the noise.**

A full-stack booking system for a small, curated calendar of nights out. Browse
events, hold seats, manage your stubs, and cancel before the doors open. Admins
get a back office for the calendar, capacity, and the numbers that matter.

[Live demo](https://admit-one-re4c.onrender.com) · [Source](https://github.com/DipanshuAmbilkar03/TDD-Kata)

> The Render free tier sleeps after a period of inactivity. The first request
> can take up to a minute while the service wakes.
>
> Demo attendee: `demo@admitone.show` / `AdmitOneDemo!2026`. Or create your own
> account — registration is open.

## Screenshots

| The calendar                                   | Booking a seat                                  |
| ---------------------------------------------- | ----------------------------------------------- |
| ![Events dashboard](docs/screenshots/home.png) | ![Booking dialog](docs/screenshots/booking.png) |

| My bookings                                   | The back office                                |
| --------------------------------------------- | ---------------------------------------------- |
| ![My bookings](docs/screenshots/bookings.png) | ![Admin dashboard](docs/screenshots/admin.png) |

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="Admit One on a phone" width="300" />
</p>

## What it does

- **For guests** — browse and search the calendar, filter by category and price,
  and see honest availability.
- **For attendees** — register, sign in, book 1–12 seats, review every stub,
  and cancel before the event starts.
- **For admins** — create, edit, search, and delete events; add seats as demand
  grows; see tickets sold, seats left, and confirmed booking value.

The rules are enforced server-side, not only in the UI:

- event codes are unique;
- ticket counts are whole numbers between 1 and the seats available;
- past events cannot be booked;
- the price is snapshotted at booking time;
- only the owner can cancel, and only before the start;
- cancelling twice is rejected;
- cancellation returns the seats to the pool.

## Stack

| Layer         | Choice                                                       |
| ------------- | ------------------------------------------------------------ |
| API           | Node.js 22, TypeScript, Express 5                            |
| Database      | PostgreSQL 17, SQL migrations, no ORM                        |
| Auth          | Short-lived JWT access token + rotating opaque refresh token |
| Frontend      | React 19, Vite, Tailwind CSS 4, Radix primitives             |
| Data fetching | TanStack Query, React Router 7                               |
| Tests         | Vitest, Supertest, Testing Library                           |
| Deploy        | Render web service + Render PostgreSQL, Dockerfile included  |

## Architecture

```
├── client/                 React SPA
│   └── src/
│       ├── components/     design system, header, booking dialog, event card
│       ├── lib/            API client, auth context, React Query hooks
│       └── pages/          events, login, register, bookings, admin, 404
├── server/                 Express API
│   ├── migrations/         schema and constraints
│   ├── src/
│   │   ├── config/         validated environment
│   │   ├── db/             pool, migration runner, seed
│   │   ├── middleware/     auth, security, errors, logging
│   │   ├── modules/        auth, events, bookings, admin
│   │   └── app.ts          middleware pipeline + SPA fallback
│   └── tests/              integration and unit tests
├── docs/screenshots/       README images
├── prompts/                working notes kept for the AI usage section
├── scripts/                screenshot capture
├── Dockerfile
└── render.yaml
```

The API and the built React app are served from one origin in production. In
development Vite runs on `:5173` and proxies `/api` to `:4000`; both origins are
on the allowlist.

## Run it locally

You need Node.js 22+, npm, and PostgreSQL 17. The included Compose file starts
PostgreSQL with the development and test databases.

```bash
git clone https://github.com/DipanshuAmbilkar03/TDD-Kata.git
cd TDD-Kata

cp .env.example .env
# Set a real JWT_SECRET (32+ characters) and admin credentials in .env.

docker compose up -d db
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Open <http://localhost:5173>. The seed creates the admin account from
`ADMIN_EMAIL` / `ADMIN_PASSWORD` and six demo events relative to today, so the
calendar never starts empty.

If you use your own PostgreSQL instead of Compose, point `DATABASE_URL` at it,
create `event_ticket` and `event_ticket_test`, then run the commands above. If
the Compose volume already existed, create the test database once:

```bash
docker compose exec db psql -U admitone -d event_ticket \
  -c 'CREATE DATABASE event_ticket_test'
```

### Tests

The integration suite talks to a real PostgreSQL database. It refuses to run
against anything whose name does not end in `_test`, and recreates the schema
on every run.

```bash
npm test                 # server + client
npm run test:coverage    # server coverage report
npm run typecheck
npm run lint
npm run format:check
```

**Test report — 11 December 2026**

| Suite                             |  Files |  Tests | Result   |
| --------------------------------- | -----: | -----: | -------- |
| Server (Vitest + Supertest)       |      8 |     63 | pass     |
| Client (Vitest + Testing Library) |      4 |     13 | pass     |
| **Total**                         | **12** | **76** | **pass** |

Server coverage: **94.09% lines**, **90.28% statements**, **94.81% functions**,
**75.87% branches**. The suite covers registration and login, refresh-token
rotation and reuse, authorization, validation, event CRUD, search, concurrent
booking (seat oversell), price snapshots, cancellation and seat restoration,
rate limiting, origin checks, and the health endpoint.

### Useful scripts

| Command                          | What it does                                      |
| -------------------------------- | ------------------------------------------------- |
| `npm run dev`                    | API and Vite dev server together                  |
| `npm run build`                  | Build the client then the server                  |
| `npm start`                      | Start the compiled server                         |
| `npm run start:deploy`           | Migrate, seed, then start (used by Render)        |
| `npm run db:migrate` / `db:seed` | Apply SQL migrations / seed admin and demo data   |
| `npm run screenshots`            | Capture the README images from a running instance |

## API

All responses use `{ "data": ... }` on success and
`{ "error": { "code", "message", "details"? } }` on failure. Auth uses
`Authorization: Bearer <accessToken>`; the refresh token travels in an httpOnly,
SameSite=Strict cookie.

| Method   | Path                        | Access   | Purpose                             |
| -------- | --------------------------- | -------- | ----------------------------------- |
| `POST`   | `/api/auth/register`        | public   | Create an attendee account          |
| `POST`   | `/api/auth/login`           | public   | Sign in, return an access token     |
| `POST`   | `/api/auth/refresh`         | cookie   | Rotate the refresh token            |
| `POST`   | `/api/auth/logout`          | public   | Revoke the current session          |
| `GET`    | `/api/auth/me`              | any user | Current profile                     |
| `GET`    | `/api/events`               | public   | Paginated event list                |
| `GET`    | `/api/events/search`        | public   | Search, category/price/sort filters |
| `GET`    | `/api/events/:id`           | public   | One event                           |
| `POST`   | `/api/events`               | admin    | Create an event                     |
| `PUT`    | `/api/events/:id`           | admin    | Update an event                     |
| `DELETE` | `/api/events/:id`           | admin    | Delete an event                     |
| `POST`   | `/api/events/:id/book`      | user     | Book seats                          |
| `POST`   | `/api/events/:id/add-seats` | admin    | Increase capacity                   |
| `GET`    | `/api/bookings/me`          | user     | My bookings                         |
| `POST`   | `/api/bookings/:id/cancel`  | owner    | Cancel and return seats             |
| `GET`    | `/api/admin/stats`          | admin    | Dashboard totals                    |
| `GET`    | `/api/health`               | public   | Liveness + database check           |

## Security notes

- Passwords are hashed with bcrypt (cost 12; cost 4 only in tests) and never
  returned by the API.
- Access tokens live in memory for 15 minutes. Refresh tokens are opaque,
  hashed at rest, rotated on every use, and revoked on logout or reuse.
- Session cookies are `httpOnly`, `SameSite=Strict`, and `Secure` in
  production.
- Helmet sets a strict CSP, HSTS in production, frame denial, and a permissions
  policy. CORS and an origin guard both use an explicit allowlist.
- Every mutating request must be JSON; Zod validates bodies, params, and query
  strings before they reach SQL. All SQL is parameterized.
- Login, refresh, booking, and admin routes have separate rate limits.
- Booking and cancellation run in transactions with row locks, so two people
  cannot take the same last seat and a retried cancel cannot restore seats twice.
- Audit-friendly pino logs include request IDs and security events without
  logging tokens or passwords.

## Deploy

The repository includes `render.yaml` for a single Render web service and a
managed PostgreSQL instance. The web service runs `npm ci && npm run build`,
then `npm run start:deploy`, which applies migrations, seeds idempotently, and
starts the API. `APP_ORIGIN` falls back to Render's `RENDER_EXTERNAL_URL`, so
the first deploy does not need the URL in advance. Set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` as secret environment variables; the seed will not overwrite an
existing admin password unless `ADMIN_RESET_PASSWORD=true`.

For any Docker host:

```bash
docker build -t admit-one .
docker run --rm -p 4000:4000 --env-file .env.production admit-one
```

Use a managed PostgreSQL URL, `NODE_ENV=production`, `COOKIE_SECURE=true`, and a
32+ character `JWT_SECRET` in `.env.production`. The image runs as a non-root
user and serves the API and SPA from port 4000.

## Design notes

The visual language borrows from letterpress ticket stubs and independent venue
programmes: cream paper, dense ink, a single cobalt accent, hairline rules,
and perforated edges. Newsreader carries the headlines, Public Sans keeps the
reading quiet, and IBM Plex Mono handles references and times. The layout is
deliberately editorial rather than dashboard-shaped, with the same voice on
mobile.

Tailwind tokens live in `client/src/styles/index.css`; reusable primitives
(button, dialog, select, badge, and friends) sit in `client/src/components/ui`.
Radix handles focus and keyboard behaviour, and every page was checked at
1440 px and 390 px.

## My AI usage

I used an AI assistant as a pair throughout: to pressure-test the brief, suggest
failing tests before implementation, review the session and booking-race
design, and explore visual directions. I made the architecture and security
calls, reviewed every diff, ran the suite, and adjusted the result by hand.
Three of the sixteen commits carry a co-author trailer; the prompts I used are
in [`prompts/`](prompts/). No secrets, `.env` files, or production credentials
are committed.
