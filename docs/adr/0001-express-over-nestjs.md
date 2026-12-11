# 0001. Express with hand-wired ports and adapters

- Status: Accepted
- Date: 2026-12-11

## Context

The API is small (eleven endpoints) but the business rules matter: seat counts, booking
windows, ownership. The rules should be testable without HTTP or a database, and the code
should make the dependency direction obvious to a reviewer.

NestJS gives modules, decorators and a DI container out of the box. Express gives routing and
middleware and nothing else.

## Decision

Use Express 5 and structure the code as ports and adapters:

- `domain/` holds entities, value objects and typed errors. It imports nothing else.
- `application/` holds one use case per class and the ports (interfaces) it needs.
- `infrastructure/` implements the ports with Prisma, bcrypt, JWT and pino.
- `interface/http/` holds controllers, routes, validation and the error mapper.
- `container.ts` is the single composition root that wires concrete classes together.

ESLint `no-restricted-imports` rules fail the build if `domain` or `application` import
from the outer layers.

## Consequences

- Use cases are tested with in-memory fakes in milliseconds. Each fake runs the same
  contract suite as its Prisma adapter, so the two cannot drift.
- Wiring is explicit, plain code in one file; there is no decorator or reflection to learn.
- We write a little more boilerplate (constructors, the container) than Nest would need.
- Express 5 forwards rejected promises from async handlers to the error middleware, so no
  wrapper is needed.
