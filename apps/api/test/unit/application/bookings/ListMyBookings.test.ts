import { beforeEach, describe, expect, it } from 'vitest';
import { ListMyBookings } from '@/application/bookings/ListMyBookings';
import type { NewBooking } from '@/application/ports/BookingRepository';
import type { Event } from '@/domain/event/Event';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryBookingRepository } from '@test/support/fakes/InMemoryBookingRepository';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';
import { FIXED_NOW } from '@test/support/FixedClock';
import { shift } from '@test/support/time';

describe('ListMyBookings', () => {
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let listMyBookings: ListMyBookings;
  let concert: Event;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    listMyBookings = new ListMyBookings(bookings);
    concert = await events.create(anEvent().withCode('ROCK-01').named('Rock Night').build());
  });

  const bookAt = (bookedAt: Date, overrides: Partial<NewBooking> = {}) =>
    bookings.create({
      userId: 'user-1',
      eventId: concert.id,
      tickets: 1,
      unitPricePaise: 10_000,
      totalPricePaise: 10_000,
      bookedAt,
      ...overrides,
    });

  it('returns only the bookings of the caller, newest first', async () => {
    const older = await bookAt(shift(FIXED_NOW, '-2d'));
    const newer = await bookAt(shift(FIXED_NOW, '-1h'));
    await bookAt(FIXED_NOW, { userId: 'someone-else' });

    const page = await listMyBookings.execute({ userId: 'user-1', page: 1, limit: 20 });

    expect(page.data.map((b) => b.id)).toEqual([newer.id, older.id]);
    expect(page.total).toBe(2);
  });

  it('includes a summary of each booked event', async () => {
    await bookAt(FIXED_NOW);

    const { data } = await listMyBookings.execute({ userId: 'user-1', page: 1, limit: 20 });

    expect(data[0]?.event).toEqual({
      id: concert.id,
      code: 'ROCK-01',
      name: 'Rock Night',
      venue: concert.venue,
      category: concert.category,
      startsAt: concert.startsAt,
    });
  });

  it('paginates and reports the total', async () => {
    for (let hour = 1; hour <= 5; hour += 1) await bookAt(shift(FIXED_NOW, `-${hour}h`));

    const page = await listMyBookings.execute({ userId: 'user-1', page: 2, limit: 2 });

    expect(page).toMatchObject({ page: 2, limit: 2, total: 5 });
    expect(page.data).toHaveLength(2);
  });

  it('returns an empty page for a user with no bookings', async () => {
    const page = await listMyBookings.execute({ userId: 'nobody', page: 1, limit: 20 });

    expect(page).toEqual({ data: [], page: 1, limit: 20, total: 0 });
  });
});
