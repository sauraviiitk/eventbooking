import { describe, expect, it } from 'vitest';
import { DeleteEvent } from '@/application/events/DeleteEvent';
import { EventHasBookingsError, EventNotFoundError } from '@/domain/event/errors';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';

describe('DeleteEvent', () => {
  it('deletes an existing event', async () => {
    const events = new InMemoryEventRepository();
    const event = await events.create(anEvent().build());

    await new DeleteEvent(events).execute(event.id);

    expect(await events.findById(event.id)).toBeNull();
  });

  it('rejects an unknown event id', async () => {
    await expect(new DeleteEvent(new InMemoryEventRepository()).execute('missing')).rejects.toThrow(
      EventNotFoundError,
    );
  });

  it('refuses to delete an event that has confirmed bookings', async () => {
    const withBookings = { delete: async () => 'has_bookings' as const };

    await expect(new DeleteEvent(withBookings).execute('event-1')).rejects.toThrow(
      EventHasBookingsError,
    );
  });
});
