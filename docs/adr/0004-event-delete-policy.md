# 0004. Refuse to delete events with confirmed bookings

- Status: Accepted
- Date: 2026-12-11

## Context

Admins can delete events. If an event with confirmed bookings were deleted, customers would
lose the record of what they bought, and the cascade would silently remove their bookings.

## Decision

`DELETE /api/events/:id` succeeds only when the event has no `CONFIRMED` booking. Otherwise
it returns `409 EVENT_HAS_BOOKINGS`. The check and the delete are one statement, so a booking
made at the same moment cannot slip in between:

```sql
DELETE FROM events
WHERE id = $id
  AND NOT EXISTS (SELECT 1 FROM bookings WHERE event_id = $id AND status = 'CONFIRMED');
```

Events whose bookings are all cancelled can be deleted; their cancelled bookings go with them.

## Alternatives considered

- **Soft delete** with an `archived_at` column: keeps history and allows "undelete", but
  every query must filter archived rows. Worth adopting if admins need to retire events that
  have sold tickets.
- **Cancel all bookings, then delete**: hides a business decision (refunds) inside a
  technical operation.

## Consequences

- Customer records are protected by the database statement itself, not only by a check in
  code.
- An admin who wants to remove a sold event must handle the bookings first.
