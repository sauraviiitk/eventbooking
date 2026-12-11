import type { Prisma } from '@prisma/client';
import type { EventSearchQuery } from '@/application/ports/EventRepository';

/** One search criterion: returns a where-clause fragment, or undefined when it does not apply. */
export type EventFilter = (query: EventSearchQuery) => Prisma.EventWhereInput | undefined;

/**
 * Open/closed: a new search filter is a new entry here; existing filters never change.
 * Name and venue use ILIKE (contains, insensitive), which the pg_trgm GIN indexes accelerate.
 */
export const EVENT_FILTERS: readonly EventFilter[] = [
  ({ now }) => ({ startsAt: { gt: now } }),
  ({ name }) => (name ? { name: { contains: name, mode: 'insensitive' } } : undefined),
  ({ venue }) => (venue ? { venue: { contains: venue, mode: 'insensitive' } } : undefined),
  ({ category }) => (category ? { category } : undefined),
  ({ from }) => (from ? { startsAt: { gte: from } } : undefined),
  ({ to }) => (to ? { startsAt: { lte: to } } : undefined),
  ({ minPricePaise }) =>
    minPricePaise === undefined ? undefined : { pricePaise: { gte: minPricePaise } },
  ({ maxPricePaise }) =>
    maxPricePaise === undefined ? undefined : { pricePaise: { lte: maxPricePaise } },
];

export function buildEventWhere(query: EventSearchQuery): Prisma.EventWhereInput {
  const clauses = EVENT_FILTERS.map((filter) => filter(query)).filter(
    (clause): clause is Prisma.EventWhereInput => clause !== undefined,
  );
  return { AND: clauses };
}
