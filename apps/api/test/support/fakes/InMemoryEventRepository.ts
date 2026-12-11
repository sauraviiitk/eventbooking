import { randomUUID } from 'node:crypto';
import type {
  DeleteEventResult,
  EventDetailsChanges,
  EventReader,
  EventWriter,
  NewEvent,
  UpcomingEventsQuery,
} from '@/application/ports/EventRepository';
import type { Page } from '@/application/shared/Page';
import type { Event } from '@/domain/event/Event';
import type { EventCode } from '@/domain/event/EventCode';
import { DuplicateEventCodeError } from '@/domain/event/errors';

export class InMemoryEventRepository implements EventReader, EventWriter {
  readonly events = new Map<string, Event>();

  async findById(id: string): Promise<Event | null> {
    return this.events.get(id) ?? null;
  }

  async findByCode(code: EventCode): Promise<Event | null> {
    return [...this.events.values()].find((event) => event.code === code.value) ?? null;
  }

  async listUpcoming({ now, page, limit }: UpcomingEventsQuery): Promise<Page<Event>> {
    const upcoming = [...this.events.values()]
      .filter((event) => event.startsAt > now)
      .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    const start = (page - 1) * limit;
    return { data: upcoming.slice(start, start + limit), page, limit, total: upcoming.length };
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

  async delete(id: string): Promise<DeleteEventResult> {
    return this.events.delete(id) ? 'deleted' : 'not_found';
  }

  /** Mirrors the unique index on events.code. */
  private assertCodeFree(code: string, exceptId?: string): void {
    const clash = [...this.events.values()].some((e) => e.code === code && e.id !== exceptId);
    if (clash) throw new DuplicateEventCodeError(code);
  }
}
