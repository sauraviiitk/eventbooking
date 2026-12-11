# Architecture Decision Records

Short records of decisions that shape the system, in the order they were made.
Each one states the context, the decision, and what it costs.

| #                                       | Decision                                          | Status   |
| --------------------------------------- | ------------------------------------------------- | -------- |
| [0001](0001-express-over-nestjs.md)     | Express with hand-wired ports and adapters        | Accepted |
| [0002](0002-atomic-seat-reservation.md) | Reserve seats with one conditional SQL update     | Accepted |
| [0003](0003-money-as-integer-paise.md)  | Money as integer paise, price snapshot on booking | Accepted |
| [0004](0004-event-delete-policy.md)     | Refuse to delete events with confirmed bookings   | Accepted |
| [0005](0005-bearer-token-in-memory.md)  | Bearer JWT, held in memory on the client          | Accepted |
