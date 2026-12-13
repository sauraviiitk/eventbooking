# Event ticket booking system

[![CI](https://github.com/sauraviiitk/eventbooking/actions/workflows/ci.yml/badge.svg)](https://github.com/sauraviiitk/eventbooking/actions/workflows/ci.yml)

Users browse and search upcoming events, book tickets and cancel their bookings; admins
create, edit and delete events and add seats. An Express + Prisma API on PostgreSQL serves a
React web app; both live in one pnpm monorepo and share their Zod contracts.

| Live     | URL                                                    |
| -------- | ------------------------------------------------------ |
| Web app  | <https://eventbooking-green.vercel.app>                |
| API      | <https://event-booking-api-ascg.onrender.com>          |
| API docs | <https://event-booking-api-ascg.onrender.com/api/docs> |
| Demo     | <https://www.youtube.com/watch?v=BFdKV4a9Qjw>          |

Log in with one of the [demo accounts](#demo-accounts).

> Free hosting tiers sleep when idle, so the first request after a while can take up to a
> minute while the API wakes up.

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Demo accounts](#demo-accounts)
- [API](#api)
- [Testing](#testing) ([test report](docs/test-report.md))
- [Deployment](#deployment)
- [Design decisions](#design-decisions)
- [My AI Usage](#my-ai-usage)

## Features

- Register and log in; passwords hashed with bcrypt, JWT bearer tokens, rate-limited auth.
- Upcoming events, paginated, soonest first; search by text, venue, category, date range and
  price range (filters combine with AND).
- Book tickets: seats are taken with one atomic SQL update, so concurrent bookings can never
  oversell an event. The ticket price is snapshotted on the booking.
- My bookings, newest first, and cancellation before the event starts (seats are released).
- Admin: create, update and delete events (deletion refused while bookings are confirmed),
  add seats.
- One error format everywhere: `{ "error": { "code", "message", "details" } }`.
- OpenAPI docs generated from the same Zod schemas that validate requests.
- A responsive React app with a booking dialog, my-bookings filters, an admin table and a
  shared create/edit form whose errors map back onto the fields. Keyboard and screen-reader
  friendly; Playwright runs axe on every main page.

| Events                                        | Booking                                     |
| --------------------------------------------- | ------------------------------------------- |
| ![Events page](docs/screenshots/events.png)   | ![Book dialog](docs/screenshots/book.png)   |
| **My bookings**                               | **Admin**                                   |
| ![My bookings](docs/screenshots/bookings.png) | ![Admin events](docs/screenshots/admin.png) |

## Architecture

```
apps/
  api/                 Express 5 + Prisma API
    src/
      domain/          entities, value objects (Money, EventCode, TicketCount), typed errors
      application/     one use case per class + the ports (interfaces) they depend on
      infrastructure/  Prisma repositories, bcrypt, JWT, pino, system clock
      interface/http/  controllers, routes, validation, error mapping, OpenAPI
      container.ts     composition root: the only place that wires concrete classes
      app.ts           builds the Express app (used by Supertest)
      server.ts        listens and shuts down gracefully
    prisma/            schema, migrations, seed
    test/              unit, integration (real Postgres) and HTTP tests
  web/                 React 19 + Vite app
    src/
      api/             typed API calls (axios) shared by the query hooks
      app/             router, query client, providers
      auth/            session hook and route guards
      components/ui/   buttons, fields, dialogs and other building blocks
      features/        events, bookings and admin pieces with their dialogs
      pages/           one component per route
      lib/             formatting, session storage, API errors
    test/              component and journey tests (Testing Library + MSW)
    e2e/               Playwright journeys and axe checks against the real API
packages/
  contracts/           Zod request schemas and DTO types shared by API and web
docs/adr/              architecture decision records
```

Dependencies point inwards: `domain` imports nothing, `application` imports only `domain`,
and ESLint rules fail the build if that is broken. Use cases depend on ports, so they are
tested against in-memory fakes; each fake runs the same contract tests as its Prisma
adapter.

The web app keeps server state in TanStack Query and forms in React Hook Form, validated
with the same Zod schemas the API uses. Styling is Tailwind CSS 4 with design tokens from
the Stitch design in `src/index.css`.

The database enforces the rules that must never break: unique event codes and emails,
`seats_available >= 0`, `tickets >= 1`, and `total = unit price × tickets`.

## Getting started

Requirements: Node 22 (see `.nvmrc`), pnpm via Corepack (`corepack enable`) and Docker.

### Run everything with Docker

```bash
docker compose up --build
```

This starts Postgres and the API on <http://localhost:3000>; migrations run on start-up.
The production image has no dev tools, so load the demo data from your machine. The
compose database is also published on `localhost:5433`:

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm --filter @event-booking/api db:seed
```

### Run the API locally

```bash
pnpm install
docker compose up -d db                 # Postgres on localhost:5433
cp apps/api/.env.example apps/api/.env  # adjust if needed
pnpm --filter @event-booking/api db:deploy
pnpm --filter @event-booking/api db:seed
pnpm --filter @event-booking/api dev    # http://localhost:3000
```

Open <http://localhost:3000/api/docs> for interactive API docs.

### Run the web app

With the API running on port 3000:

```bash
pnpm --filter @event-booking/web dev    # http://localhost:5173
```

The dev server proxies `/api` to `localhost:3000`, so no configuration is needed locally.
Log in with one of the [demo accounts](#demo-accounts).

### Useful scripts

| Command                                             | What it does                        |
| --------------------------------------------------- | ----------------------------------- |
| `pnpm lint` / `pnpm format:check`                   | ESLint and Prettier across the repo |
| `pnpm typecheck`                                    | `tsc --noEmit` in every workspace   |
| `pnpm --filter @event-booking/api test:unit`        | Fast tests, no database             |
| `pnpm --filter @event-booking/api test:integration` | Prisma and HTTP tests on Postgres   |
| `pnpm --filter @event-booking/api test:coverage`    | All API tests with coverage report  |
| `pnpm --filter @event-booking/api build`            | Bundle the server into `dist/`      |
| `pnpm --filter @event-booking/web test:coverage`    | Web tests with coverage report      |
| `pnpm --filter @event-booking/web test:e2e`         | Playwright, needs the API running   |
| `pnpm --filter @event-booking/web build`            | Production build into `dist/`       |

## Environment variables

Set in `apps/api/.env` (copied from `.env.example`).

| Variable              | Required | Default                 | Purpose                                   |
| --------------------- | -------- | ----------------------- | ----------------------------------------- |
| `DATABASE_URL`        | yes      |                         | PostgreSQL connection string              |
| `JWT_SECRET`          | yes      |                         | HS256 signing key, at least 32 characters |
| `JWT_EXPIRES_IN`      | no       | `1h`                    | Token lifetime                            |
| `PORT`                | no       | `3000`                  | HTTP port                                 |
| `NODE_ENV`            | no       | `development`           | `development`, `test` or `production`     |
| `CORS_ORIGIN`         | no       | `http://localhost:5173` | Comma-separated list of allowed origins   |
| `BCRYPT_COST`         | no       | `12`                    | bcrypt work factor                        |
| `AUTH_RATE_LIMIT_MAX` | no       | `20`                    | Auth requests per IP per 15 minutes       |
| `LOG_LEVEL`           | no       | `info`                  | pino log level                            |
| `ADMIN_EMAIL`         | seed     |                         | Admin account created by the seed script  |
| `ADMIN_PASSWORD`      | seed     |                         | Its password                              |

The web app reads one variable, `VITE_API_URL`: the API's origin, such as
`https://event-booking-api.onrender.com`. Leave it empty locally to use the dev proxy.

## Demo accounts

Created by the seed script, together with twelve sample events across all categories
(one sold out, one nearly sold out).

| Role  | Email               | Password     |
| ----- | ------------------- | ------------ |
| Admin | `admin@example.com` | `Admin12345` |
| User  | `user@example.com`  | `User12345`  |

Registration always creates a regular user; admins come only from the seed.

## API

All routes are under `/api`. Every route except health and auth needs
`Authorization: Bearer <token>`.

| Method | Path                    | Who   | Notes                                              |
| ------ | ----------------------- | ----- | -------------------------------------------------- |
| POST   | `/auth/register`        | any   | Returns `{ user, token }`                          |
| POST   | `/auth/login`           | any   | Same error for unknown email and bad password      |
| GET    | `/events`               | user  | Upcoming events, `?page=&limit=`                   |
| GET    | `/events/search`        | user  | `q, venue, category, from, to, minPrice, maxPrice` |
| POST   | `/events`               | admin | Create                                             |
| PUT    | `/events/:id`           | admin | Edit details (not seats)                           |
| DELETE | `/events/:id`           | admin | `409 EVENT_HAS_BOOKINGS` if bookings confirmed     |
| POST   | `/events/:id/add-seats` | admin | `{ seats }`                                        |
| POST   | `/events/:id/book`      | user  | `{ tickets }`; `409 SEATS_UNAVAILABLE`             |
| GET    | `/bookings/me`          | user  | Newest first, with event summary                   |
| POST   | `/bookings/:id/cancel`  | owner | Releases the seats                                 |
| GET    | `/health`               | any   | Checks the database                                |

Money is returned as a rupee string (`"1499.00"`) with the exact integer paise alongside
(`149900`). Times are ISO 8601 in UTC.

| Status | Meaning                                                                           |
| ------ | --------------------------------------------------------------------------------- |
| 400    | Validation failed (`details.issues` lists each field)                             |
| 401    | Missing or invalid token, or wrong credentials                                    |
| 403    | Admin only, or not your booking                                                   |
| 404    | Event or booking not found                                                        |
| 409    | Duplicate code or email, seats unavailable, already cancelled, event has bookings |
| 422    | The event has already started                                                     |
| 429    | Too many auth attempts                                                            |

## Testing

Tests were written first; the commit history shows each `test:` commit followed by the
`feat:` commit that made it pass. **[Test report](docs/test-report.md):** 438 tests across
all suites, all passing, with coverage and a map from each business rule to its tests.

- **Unit** — domain rules and use cases with in-memory fakes and a fixed clock.
- **Contract** — the same suites run against each in-memory fake and its Prisma adapter.
- **Integration and HTTP** — Prisma adapters and every endpoint through Supertest against a
  real PostgreSQL 16 (Testcontainers locally, a service container in CI).
- **Concurrency** — 25 parallel requests for an event with 10 seats: exactly 10 succeed and
  seats end at 0. Parallel cancellations release seats only once.

The web app has its own layers:

- **Unit** — formatting, filters, the event form schema, the session store and API errors.
- **Component and journey** — each page rendered with the real router and query client,
  with the network mocked by MSW: log in, filter events, book, cancel, and every admin
  action, including server errors mapped onto form fields.
- **End to end** — Playwright drives Chromium against the real API and database: register
  and log in, book and cancel tickets, and create, top up and delete an event. axe fails the
  run on any serious WCAG 2 A/AA violation.

CI runs lint, format and typecheck; API tests with a 90% coverage floor (about 95% today);
web tests with coverage (about 96% of statements); the web production build; the
Playwright suite against a seeded Postgres; and the Docker image build. It runs on every
pull request and push to `main`.

## Deployment

| Piece    | Platform | Setup                                                                               |
| -------- | -------- | ----------------------------------------------------------------------------------- |
| Database | Neon     | Postgres 16; use the direct connection string for `DATABASE_URL`                    |
| API      | Render   | Docker web service from [render.yaml](render.yaml); health check `/api/health`      |
| Web      | Vercel   | Root directory `apps/web` ([vercel.json](apps/web/vercel.json)); set `VITE_API_URL` |

The API container applies pending migrations before it starts. On every push to `main`
that passes lint, tests and the image build, CI calls the Render deploy hook stored in the
`RENDER_DEPLOY_HOOK_URL` repository secret. Set `CORS_ORIGIN` on Render to the web app's
URL, then run the seed once against Neon:

```bash
DATABASE_URL=<neon-direct-url> ADMIN_EMAIL=... ADMIN_PASSWORD=... \
  pnpm --filter @event-booking/api exec prisma db seed
```

## Design decisions

See [docs/adr](docs/adr/README.md): Express with ports and adapters, the atomic seat update,
money as integer paise, the delete policy and token storage.

## My AI Usage

**Tools**

- **Claude Code** (Anthropic's coding agent, model Claude Opus) in VS Code, on a Claude Pro
  plan. I used it throughout the project, in one long session.
- **Google Stitch** (Google's AI UI design tool), to generate the screen designs from a
  prompt Claude wrote. The prompt is in the Claude Code transcript.

- **Chat history:** the full session transcript is in [prompts/](prompts/), exactly as
  Claude Code saved it (`.jsonl`), with only credentials, personal details and local paths
  redacted.
- **Co-authorship:** every commit carries a `Co-authored-by: Claude` trailer, since Claude
  wrote or helped with all of them.

**What I did**

- Worked out the system design: the monorepo layout, ports and adapters in the API, the
  data model, how overselling is prevented, and how money and dates are handled.
- Wrote the step-by-step implementation plan the project was built from.
- Generated and refined the user interface designs in Google Stitch.
- Deployed everything: the database on Neon, the API on Render and the web app on Vercel,
  including the environment and CORS setup.
- Reviewed the work as it progressed and tested the running app myself.

**What Claude did**

- Wrote the code and tests from my plan, one small step at a time, with each failing test
  committed before the code that makes it pass.
- Wrote the prompt I used to generate the UI in Stitch, then built the React app from
  those screens.
- Set up the tooling: linting, CI, Docker and the Playwright end-to-end and accessibility
  tests.
- Helped me debug the deployment, for example a CORS mismatch between Vercel and Render,
  and using Neon's direct connection for migrations.

**Reflection**

Writing the design and plan first made the AI far more useful: it had clear boundaries
and acceptance criteria, so its output stayed consistent and easy to review. Building
test-first meant every change was checked automatically, which is what made it safe to
move quickly with generated code. Running the real app still caught things the tests
did not, such as colour contrast, a "₹0.00" that should read "Free", and deployment
configuration. AI sped up the implementation a lot, but the design decisions, the review
and the responsibility for the result stayed with me.
