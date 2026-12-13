# Test report

Results of every test suite, run locally on 13 Dec 2026 against commit `main`. The same
suites run in CI on every push and pull request
([latest runs](https://github.com/sauraviiitk/eventbooking/actions/workflows/ci.yml)).

## Summary

| Suite                    | Tool                            | Files | Tests   | Result   |
| ------------------------ | ------------------------------- | ----- | ------- | -------- |
| Contracts (shared Zod)   | Vitest                          | 3     | 38      | ✅ pass  |
| API unit                 | Vitest, in-memory fakes         | 26    | 181     | ✅ pass  |
| API integration and HTTP | Vitest, Supertest, Postgres 16  | 12    | 92      | ✅ pass  |
| Web unit and component   | Vitest, Testing Library, MSW    | 14    | 119     | ✅ pass  |
| End to end               | Playwright (Chromium), axe-core | 4     | 8       | ✅ pass  |
| **Total**                |                                 | 59    | **438** | **pass** |

## Coverage

| Package | Statements | Branches | Functions | Lines  | Floor enforced in CI                |
| ------- | ---------- | -------- | --------- | ------ | ----------------------------------- |
| API     | 95.21%     | 95.69%   | 96.93%    | 95.21% | 90% on all four                     |
| Web     | 96.55%     | 91.76%   | 84.74%    | 96.55% | 90% statements and lines, 85% / 80% |

## Business rules and the tests that prove them

| Rule                                                        | Where it is tested                                                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Event codes are unique on create and update                 | `CreateEvent`, `UpdateEvent` unit tests; `PrismaEventRepository`; `api/events.test.ts`                |
| Tickets are a whole number ≥ 1 and ≤ seats available        | `TicketCount` (10 cases); `BookTickets`; `api/booking.test.ts`                                        |
| Rejected bookings leave seats unchanged                     | `BookTickets`; `PrismaBooking`; `api/booking.test.ts`                                                 |
| Seats can never be oversold                                 | `booking.concurrency.test.ts`: 25 parallel one-ticket bookings for 10 seats, exactly 10 succeed       |
| Past events cannot be booked                                | `BookTickets`; `api/booking.test.ts` (422); web `lib/events.test.ts` and `booking.test.tsx`           |
| Booking stores user, event, tickets, total, time and status | `BookTickets`; `PrismaBookingRepository`; `api/my-bookings.test.ts`                                   |
| Total = price at booking time × tickets                     | `Money` (16 cases); `BookTickets`; `api/booking.test.ts` (price change after booking keeps old total) |
| Only the owner can cancel, only before the event starts     | `CancelBooking`; `api/my-bookings.test.ts` (403 for another user, 422 after start)                    |
| A booking cannot be cancelled twice; seats return once      | `CancelBooking`; `api/my-bookings.test.ts` (409 on a second cancel; parallel cancels release once)    |
| Admin-only routes reject regular users                      | `authenticate` middleware tests; `api/events.test.ts`; `api/add-seats.test.ts`                        |
| Book button disabled when sold out or started               | web `events.test.tsx` (sold out); web `lib/events.test.ts` (`canBook`: sold out, started)             |
| Events with confirmed bookings cannot be deleted            | `DeleteEvent`; `api/delete-policy.test.ts`; web `admin-events.test.tsx`                               |

## End-to-end journeys

Run against the real API and database:

- A visitor registers, logs out and logs back in.
- Wrong credentials show an error and keep the visitor on the login page.
- Signed-out visitors are sent to the login page.
- A user books tickets, sees them in My bookings and cancels them.
- An admin creates an event, adds seats and deletes it.
- The login, register, events, my bookings and admin pages have no serious or critical
  WCAG 2 A/AA violations (axe-core).

## Reproduce

```bash
docker compose up -d db                           # API tests also start their own Postgres
pnpm --filter @event-booking/contracts test
pnpm --filter @event-booking/api test:coverage    # needs Docker
pnpm --filter @event-booking/web test:coverage
docker compose up -d && pnpm --filter @event-booking/web test:e2e   # needs the API on :3000
```

HTML coverage reports are written to `apps/api/coverage` and `apps/web/coverage`, and CI
uploads them as build artifacts.
