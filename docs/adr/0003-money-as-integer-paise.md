# 0003. Money as integer paise, price snapshot on booking

- Status: Accepted
- Date: 2026-12-11

## Context

Floating-point numbers cannot represent most decimal fractions exactly
(`0.1 + 0.2 !== 0.3`), so totals computed from rupee floats can be off by a paisa. The brief
also requires a booking to keep the ticket price at the time of booking, even if the admin
changes the event price later.

## Decision

- Store every amount as an integer number of paise (`price_paise`, `unit_price_paise`,
  `total_price_paise`). The `Money` value object does the arithmetic and rejects
  non-integer or negative values.
- Accept prices as rupee strings or numbers with at most two decimals, and convert them at
  the edge with string parsing, not float maths.
- Return money as a two-decimal rupee string (`"1499.00"`) together with the exact paise
  value, so clients can display it directly or calculate with it.
- Copy the unit price onto each booking. A database check enforces
  `total_price_paise = unit_price_paise * tickets`.

## Consequences

- Totals are exact and the database rejects an inconsistent booking row.
- A later price change never alters an existing booking; an API test covers this.
- Clients must not parse the rupee string as a float for maths; they should use the paise.
