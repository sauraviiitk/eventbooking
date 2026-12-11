import { randomUUID } from 'node:crypto';
import type {
  DeleteEventResult,
  EventDetailsChanges,
  EventReader,
  EventSearchQuery,
  EventWriter,
  NewEvent,
  UpcomingEventsQuery,
} from '@/application/ports/EventRepository';
import type {
  EventSeatAdder,
  EventSeatReserver,
  SeatReservation,
} from '@/application/ports/EventSeatReserver';
import type { Page } from '@/application/shared/Page';
import type { Event } from '@/domain/event/Event';
import type { EventCode } from '@/domain/event/EventCode';
import { DuplicateEventCodeError } from '@/domain/event/errors';

const contains = (text: string, part: string) => text.toLowerCase().includes(part.toLowerCase());

/** In-memory equivalents of the Prisma filters; the contract suite keeps them in step. */
const FILTERS: ReadonlyArray<(event: Event, q: EventSearchQuery) => boolean> = [
  (e, q) => e.startsAt > q.now,
  (e, q) => !q.name || contains(e.name, q.name),
  (e, q) => !q.venue || contains(e.venue, q.venue),
  (e, q) => !q.category || e.category === q.category,
  (e, q) => !q.from || e.startsAt >= q.from,
  (e, q) => !q.to || e.startsAt <= q.to,
  (e, q) => q.minPricePaise === undefined || e.pricePaise >= q.minPricePaise,
  (e, q) => q.maxPricePaise === undefined || e.pricePaise <= q.maxPricePaise,
];

export class InMemoryEventRepository
  implements EventReader, EventWriter, EventSeatReserver, EventSeatAdder
{
  readonly events = new Map<string, Event>();

  async findById(id: string): Promise<Event | null> {
    return this.events.get(id) ?? null;
  }

  async findByCode(code: EventCode): Promise<Event | null> {
    return [...this.events.values()].find((event) => event.code === code.value) ?? null;
  }

  async listUpcoming(query: UpcomingEventsQuery): Promise<Page<Event>> {
    return this.search(query);
  }

  async search(query: EventSearchQuery): Promise<Page<Event>> {
    const matching = [...this.events.values()]
      .filter((event) => FILTERS.every((matches) => matches(event, query)))
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    const start = (query.page - 1) * query.limit;
    return {
      data: matching.slice(start, start + query.limit),
      page: query.page,
      limit: query.limit,
      total: matching.length,
    };
  }

  async create(input: NewEvent): Promise<Event> {
    this.assertCodeFree(input.code.value);
    const now = new Date();
    const event: Event = {
      ...input,
      id: randomUUID(),
      code: input.code.value,
      createdAt: now,
      updatedAt: now,
    };
    this.events.set(event.id, event);
    return event;
  }

  async update(id: string, changes: EventDetailsChanges): Promise<Event | null> {
    const existing = this.events.get(id);
    if (!existing) return null;
    if (changes.code) this.assertCodeFree(changes.code.value, id);

    const { code, ...rest } = changes;
    const updated: Event = {
      ...existing,
      ...rest,
      ...(code ? { code: code.value } : {}),
      updatedAt: new Date(),
    };
    this.events.set(id, updated);
    return updated;
  }

  async reserveSeats(eventId: string, tickets: number, now: Date): Promise<SeatReservation | null> {
    const event = this.events.get(eventId);
    if (!event || event.startsAt <= now || event.seatsAvailable < tickets) return null;

    const seatsAvailable = event.seatsAvailable - tickets;
    this.events.set(eventId, { ...event, seatsAvailable, updatedAt: new Date() });
    return { pricePaise: event.pricePaise, seatsAvailable };
  }

  async releaseSeats(eventId: string, tickets: number): Promise<void> {
    const event = this.events.get(eventId);
    if (event) {
      this.events.set(eventId, { ...event, seatsAvailable: event.seatsAvailable + tickets });
    }
  }

  async addSeats(eventId: string, seats: number): Promise<Event | null> {
    const event = this.events.get(eventId);
    if (!event) return null;
    const updated = {
      ...event,
      seatsAvailable: event.seatsAvailable + seats,
      updatedAt: new Date(),
    };
    this.events.set(eventId, updated);
    return updated;
  }

  async delete(id: string): Promise<DeleteEventResult> {
    return this.events.delete(id) ? 'deleted' : 'not_found';
  }

  /** Mirrors the unique index on events.code. */
  private assertCodeFree(code: string, exceptId?: string): void {
    const clash = [...this.events.values()].some((e) => e.code === code && e.id !== exceptId);
    if (clash) throw new DuplicateEventCodeError(code);
  }
}
