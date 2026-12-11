# 0002. Reserve seats with one conditional SQL update

- Status: Accepted
- Date: 2026-12-11

## Context

Many users can book the last seats of an event at the same moment. The obvious approach
reads `seats_available`, checks it in code, then writes the new value. Under concurrency two
requests can both read "10 left" and both succeed, overselling the event. A test that sends
25 parallel requests for an event with 10 seats confirmed this: all 25 succeeded.

## Decision

Take seats with a single statement that checks and decrements in one step:

```sql
UPDATE events
SET seats_available = seats_available - $tickets, updated_at = now()
WHERE id = $eventId AND seats_available >= $tickets AND starts_at > $now
RETURNING price_paise, seats_available;
```

No row returned means the reservation failed; only then does the use case read the event to
report why (not found, already started, or not enough seats).

The reservation and the booking insert run in one transaction (`UnitOfWork`), so a failed
insert gives the seats back. Cancellation uses the same idea: `UPDATE bookings ... WHERE
status = 'CONFIRMED'` so two parallel cancels cannot both release the seats.

A `CHECK (seats_available >= 0)` constraint is the last line of defence.

## Consequences

- The concurrency test now passes reliably: exactly 10 bookings succeed and seats end at 0.
- No explicit row locks, isolation level changes or retry loops are needed.
- The price returned by the same statement is the one snapshotted on the booking, so the
  price and the seats come from the same moment.
- `EventSeatReserver` is the only port that changes seat counts; `PUT /events/:id` cannot.
