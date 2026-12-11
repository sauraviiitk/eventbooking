import type { EventSeatAdder } from '@/application/ports/EventSeatReserver';
import type { Event } from '@/domain/event/Event';
import { EventNotFoundError, InvalidSeatIncrementError } from '@/domain/event/errors';

export interface AddSeatsInput {
  eventId: string;
  seats: number;
}

export class AddSeats {
  constructor(private readonly seats: EventSeatAdder) {}

  async execute({ eventId, seats }: AddSeatsInput): Promise<Event> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new InvalidSeatIncrementError(seats);
    }
    const event = await this.seats.addSeats(eventId, seats);
    if (!event) {
      throw new EventNotFoundError(eventId);
    }
    return event;
  }
}
