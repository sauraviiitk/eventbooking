import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import type {
  BookingReader,
  BookingWriter,
  NewBooking,
} from '@/application/ports/BookingRepository';
import type { NewEvent } from '@/application/ports/EventRepository';
import type { Event } from '@/domain/event/Event';
import { anEvent } from '../builders/EventBuilder';
import { FIXED_NOW } from '../FixedClock';
import { shift } from '../time';

export interface BookingStoreFixture {
  bookings: BookingReader & BookingWriter;
  createEvent(event: NewEvent): Promise<Event>;
  /** Returns the id of a user that bookings may reference. */
  createUser(): Promise<string>;
}

export function describeBookingRepositoryContract(
  name: string,
  createFixture: () => Promise<BookingStoreFixture> | BookingStoreFixture,
): void {
  describe(`${name} (booking repository contract)`, () => {
    let fixture: BookingStoreFixture;
    let event: Event;
    let userId: string;

    beforeEach(async () => {
      fixture = await createFixture();
      event = await fixture.createEvent(anEvent().withCode('JAZZ-01').named('Jazz Night').build());
      userId = await fixture.createUser();
    });

    const book = (overrides: Partial<NewBooking> = {}) =>
      fixture.bookings.create({
        userId,
        eventId: event.id,
        tickets: 2,
        unitPricePaise: 50_000,
        totalPricePaise: 100_000,
        bookedAt: FIXED_NOW,
        ...overrides,
      });

    it('creates a CONFIRMED booking that can be found by id', async () => {
      const created = await book();

      expect(created).toMatchObject({ status: 'CONFIRMED', cancelledAt: null, tickets: 2 });
      expect(await fixture.bookings.findById(created.id)).toEqual(created);
    });

    it('finds nothing for an unknown id', async () => {
      expect(await fixture.bookings.findById(randomUUID())).toBeNull();
    });

    it('cancels a confirmed booking once, recording when', async () => {
      const created = await book();
      const at = shift(FIXED_NOW, '1h');

      expect(await fixture.bookings.markCancelled(created.id, at)).toEqual({
        ...created,
        status: 'CANCELLED',
        cancelledAt: at,
      });
      expect(await fixture.bookings.markCancelled(created.id, at)).toBeNull();
    });

    it('returns null when cancelling an unknown booking', async () => {
      expect(await fixture.bookings.markCancelled(randomUUID(), FIXED_NOW)).toBeNull();
    });

    it("lists a user's bookings newest first with event summaries", async () => {
      const older = await book({ bookedAt: shift(FIXED_NOW, '-1d') });
      const newer = await book();
      await book({ userId: await fixture.createUser() });

      const page = await fixture.bookings.listByUser(userId, { page: 1, limit: 10 });

      expect(page).toMatchObject({ page: 1, limit: 10, total: 2 });
      expect(page.data.map((b) => b.id)).toEqual([newer.id, older.id]);
      expect(page.data[0]).toEqual({
        ...newer,
        event: {
          id: event.id,
          code: 'JAZZ-01',
          name: 'Jazz Night',
          venue: event.venue,
          category: event.category,
          startsAt: event.startsAt,
        },
      });
    });

    it('pages the list', async () => {
      for (let hour = 1; hour <= 3; hour += 1)
        await book({ bookedAt: shift(FIXED_NOW, `-${hour}h`) });

      const page = await fixture.bookings.listByUser(userId, { page: 2, limit: 2 });

      expect(page.total).toBe(3);
      expect(page.data).toHaveLength(1);
    });
  });
}
