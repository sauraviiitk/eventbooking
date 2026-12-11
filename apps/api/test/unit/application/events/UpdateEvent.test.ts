import { beforeEach, describe, expect, it } from 'vitest';
import { UpdateEvent } from '@/application/events/UpdateEvent';
import type { Event } from '@/domain/event/Event';
import {
  DuplicateEventCodeError,
  EventInPastError,
  EventNotFoundError,
} from '@/domain/event/errors';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';
import { FIXED_NOW, FixedClock } from '@test/support/FixedClock';
import { shift } from '@test/support/time';

describe('UpdateEvent', () => {
  let events: InMemoryEventRepository;
  let updateEvent: UpdateEvent;
  let event: Event;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    updateEvent = new UpdateEvent(events, new FixedClock());
    event = await events.create(anEvent().withCode('ORIGINAL').withSeats(40).build());
  });

  it('updates the given details and leaves the rest untouched', async () => {
    const updated = await updateEvent.execute({
      id: event.id,
      changes: { name: ' New Name ', price: '750' },
    });

    expect(updated).toMatchObject({
      name: 'New Name',
      pricePaise: 75_000,
      venue: event.venue,
      code: 'ORIGINAL',
      seatsAvailable: 40,
    });
  });

  it('allows updating an event while keeping its own code', async () => {
    const updated = await updateEvent.execute({
      id: event.id,
      changes: { code: 'original', venue: 'New Hall' },
    });

    expect(updated).toMatchObject({ code: 'ORIGINAL', venue: 'New Hall' });
  });

  it("rejects updating an event to another event's code", async () => {
    await events.create(anEvent().withCode('TAKEN').build());

    await expect(updateEvent.execute({ id: event.id, changes: { code: 'taken' } })).rejects.toThrow(
      DuplicateEventCodeError,
    );
  });

  it('rejects moving the start time into the past', async () => {
    await expect(
      updateEvent.execute({ id: event.id, changes: { startsAt: shift(FIXED_NOW, '-1h') } }),
    ).rejects.toThrow(EventInPastError);
  });

  it('rejects an unknown event id', async () => {
    await expect(updateEvent.execute({ id: 'missing', changes: { name: 'x' } })).rejects.toThrow(
      EventNotFoundError,
    );
  });
});
