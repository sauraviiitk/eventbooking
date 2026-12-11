import { beforeEach, describe, expect, it } from 'vitest';
import { AddSeats } from '@/application/events/AddSeats';
import type { Event } from '@/domain/event/Event';
import { EventNotFoundError, InvalidSeatIncrementError } from '@/domain/event/errors';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';

describe('AddSeats', () => {
  let events: InMemoryEventRepository;
  let addSeats: AddSeats;
  let event: Event;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    addSeats = new AddSeats(events);
    event = await events.create(anEvent().withSeats(0).build());
  });

  it('adds seats to a sold-out event', async () => {
    const updated = await addSeats.execute({ eventId: event.id, seats: 25 });

    expect(updated.seatsAvailable).toBe(25);
  });

  it.each([0, -3, 2.5])('rejects adding %d seats', async (seats) => {
    await expect(addSeats.execute({ eventId: event.id, seats })).rejects.toThrow(
      InvalidSeatIncrementError,
    );
  });

  it('rejects an unknown event', async () => {
    await expect(addSeats.execute({ eventId: 'missing', seats: 1 })).rejects.toThrow(
      EventNotFoundError,
    );
  });
});
