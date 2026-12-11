import type { Clock } from '@/application/ports/Clock';
import type { EventReader, EventWriter } from '@/application/ports/EventRepository';
import type { Category } from '@/domain/event/Category';
import { type Event, hasStarted } from '@/domain/event/Event';
import { EventCode } from '@/domain/event/EventCode';
import {
  DuplicateEventCodeError,
  EventInPastError,
  InvalidSeatCountError,
} from '@/domain/event/errors';
import { Money } from '@/domain/shared/Money';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  /** Rupees as a decimal string, e.g. "1499.50". */
  price: string;
  seats: number;
}

export class CreateEvent {
  constructor(
    private readonly events: EventReader & EventWriter,
    private readonly clock: Clock,
  ) {}

  async execute(input: CreateEventInput): Promise<Event> {
    const code = EventCode.of(input.code);
    const price = Money.fromRupees(input.price);
    if (!Number.isInteger(input.seats) || input.seats < 0) {
      throw new InvalidSeatCountError(input.seats);
    }
    if (hasStarted(input, this.clock.now())) {
      throw new EventInPastError(input.startsAt);
    }
    // Friendly early check; the unique index in the store remains the guard against races.
    if (await this.events.findByCode(code)) {
      throw new DuplicateEventCodeError(code.value);
    }

    return this.events.create({
      code,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category,
      startsAt: input.startsAt,
      pricePaise: price.paise,
      seatsAvailable: input.seats,
    });
  }
}
