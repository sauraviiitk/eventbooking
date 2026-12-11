import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EventReader, EventWriter } from '@/application/ports/EventRepository';
import type { EventSeatReserver } from '@/application/ports/EventSeatReserver';
import type { Event } from '@/domain/event/Event';
import { anEvent } from '../builders/EventBuilder';
import { FIXED_NOW } from '../FixedClock';
import { shift } from '../time';

type SeatStore = EventSeatReserver & Pick<EventWriter, 'create'> & Pick<EventReader, 'findById'>;

export function describeSeatReserverContract(
  name: string,
  createStore: () => Promise<SeatStore> | SeatStore,
): void {
  describe(`${name} (seat reserver contract)`, () => {
    let store: SeatStore;
    let event: Event;

    beforeEach(async () => {
      store = await createStore();
      event = await store.create(
        anEvent().withSeats(5).pricedAtPaise(12_345).startingIn('1d').build(),
      );
    });

    const seatsLeft = async () => (await store.findById(event.id))?.seatsAvailable;

    it('takes the seats and returns the current price and seats left', async () => {
      expect(await store.reserveSeats(event.id, 3, FIXED_NOW)).toEqual({
        pricePaise: 12_345,
        seatsAvailable: 2,
      });
      expect(await seatsLeft()).toBe(2);
    });

    it('can take the very last seats', async () => {
      expect(await store.reserveSeats(event.id, 5, FIXED_NOW)).toMatchObject({ seatsAvailable: 0 });
    });

    it('returns null and leaves seats unchanged when not enough are left', async () => {
      expect(await store.reserveSeats(event.id, 6, FIXED_NOW)).toBeNull();
      expect(await seatsLeft()).toBe(5);
    });

    it('returns null once the event has started', async () => {
      expect(await store.reserveSeats(event.id, 1, event.startsAt)).toBeNull();
      expect(await store.reserveSeats(event.id, 1, shift(event.startsAt, '1m'))).toBeNull();
      expect(await seatsLeft()).toBe(5);
    });

    it('returns null for an unknown event', async () => {
      expect(await store.reserveSeats(randomUUID(), 1, FIXED_NOW)).toBeNull();
    });

    it('gives released seats back', async () => {
      await store.reserveSeats(event.id, 4, FIXED_NOW);

      await store.releaseSeats(event.id, 3);

      expect(await seatsLeft()).toBe(4);
    });
  });
}
