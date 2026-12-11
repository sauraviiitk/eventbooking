import type { Clock } from '@/application/ports/Clock';
import type {
  EventDetailsChanges,
  EventReader,
  EventWriter,
} from '@/application/ports/EventRepository';
import type { Category } from '@/domain/event/Category';
import { type Event, hasStarted } from '@/domain/event/Event';
import { EventCode } from '@/domain/event/EventCode';
import {
  DuplicateEventCodeError,
  EventInPastError,
  EventNotFoundError,
} from '@/domain/event/errors';
import { Money } from '@/domain/shared/Money';

export interface UpdateEventInput {
  id: string;
  changes: {
    code?: string;
    name?: string;
    venue?: string;
    category?: Category;
    startsAt?: Date;
    price?: string;
  };
}

/** Edits event details only; seat counts have a single owner (add-seats, booking, cancel). */
export class UpdateEvent {
  constructor(
    private readonly events: EventReader & EventWriter,
    private readonly clock: Clock,
  ) {}

  async execute({ id, changes }: UpdateEventInput): Promise<Event> {
    const existing = await this.events.findById(id);
    if (!existing) {
      throw new EventNotFoundError(id);
    }

    const details = await this.toDetails(id, changes);
    const updated = await this.events.update(id, details);
    if (!updated) {
      throw new EventNotFoundError(id);
    }
    return updated;
  }

  private async toDetails(
    id: string,
    changes: UpdateEventInput['changes'],
  ): Promise<EventDetailsChanges> {
    const details: EventDetailsChanges = {};

    if (changes.code !== undefined) {
      const code = EventCode.of(changes.code);
      const holder = await this.events.findByCode(code);
      if (holder && holder.id !== id) {
        throw new DuplicateEventCodeError(code.value);
      }
      details.code = code;
    }
    if (changes.startsAt !== undefined) {
      if (hasStarted({ startsAt: changes.startsAt }, this.clock.now())) {
        throw new EventInPastError(changes.startsAt);
      }
      details.startsAt = changes.startsAt;
    }
    if (changes.price !== undefined) details.pricePaise = Money.fromRupees(changes.price).paise;
    if (changes.name !== undefined) details.name = changes.name.trim();
    if (changes.venue !== undefined) details.venue = changes.venue.trim();
    if (changes.category !== undefined) details.category = changes.category;

    return details;
  }
}
