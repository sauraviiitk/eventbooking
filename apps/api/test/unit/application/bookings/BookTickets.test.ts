import { beforeEach, describe, expect, it } from 'vitest';
import { BookTickets } from '@/application/bookings/BookTickets';
import {
  EventAlreadyStartedError,
  InvalidTicketCountError,
  SeatsUnavailableError,
} from '@/domain/booking/errors';
import { EventNotFoundError } from '@/domain/event/errors';
import type { Event } from '@/domain/event/Event';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryBookingRepository } from '@test/support/fakes/InMemoryBookingRepository';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';
import { InMemoryUnitOfWork } from '@test/support/fakes/InMemoryUnitOfWork';
import { FIXED_NOW, FixedClock } from '@test/support/FixedClock';

describe('BookTickets', () => {
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let clock: FixedClock;
  let bookTickets: BookTickets;
  let event: Event;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    clock = new FixedClock();
    bookTickets = new BookTickets(new InMemoryUnitOfWork(events, bookings), clock);
    event = await events.create(anEvent().withSeats(5).pricedAtPaise(150_050).build());
  });

  const seatsLeft = async () => (await events.findById(event.id))?.seatsAvailable;

  it('stores user, event, tickets, total = price x tickets, booked_at and CONFIRMED', async () => {
    const booking = await bookTickets.execute({ userId: 'user-1', eventId: event.id, tickets: 3 });

    expect(booking).toMatchObject({
      userId: 'user-1',
      eventId: event.id,
      tickets: 3,
      unitPricePaise: 150_050,
      totalPricePaise: 450_150,
      status: 'CONFIRMED',
      bookedAt: FIXED_NOW,
      cancelledAt: null,
    });
    expect(bookings.all()).toHaveLength(1);
  });

  it('takes the booked tickets out of the seats available', async () => {
    await bookTickets.execute({ userId: 'user-1', eventId: event.id, tickets: 2 });

    expect(await seatsLeft()).toBe(3);
  });

  it('rejects zero tickets before touching seats', async () => {
    await expect(
      bookTickets.execute({ userId: 'user-1', eventId: event.id, tickets: 0 }),
    ).rejects.toThrow(InvalidTicketCountError);
    expect(await seatsLeft()).toBe(5);
  });

  it('rejects more tickets than seats available and keeps seats unchanged', async () => {
    await bookTickets.execute({ userId: 'user-1', eventId: event.id, tickets: 2 });

    const attempt = bookTickets.execute({ userId: 'user-2', eventId: event.id, tickets: 4 });

    await expect(attempt).rejects.toThrow(SeatsUnavailableError);
    await expect(attempt).rejects.toThrow('Only 3 seats left');
    expect(await seatsLeft()).toBe(3);
    expect(bookings.all()).toHaveLength(1);
  });

  it('rejects booking an event that started a minute ago', async () => {
    clock.set(new Date(event.startsAt.getTime() + 60_000));

    await expect(
      bookTickets.execute({ userId: 'user-1', eventId: event.id, tickets: 1 }),
    ).rejects.toThrow(EventAlreadyStartedError);
    expect(await seatsLeft()).toBe(5);
  });

  it('rejects booking an event at the exact moment it starts', async () => {
    clock.set(event.startsAt);

    await expect(
      bookTickets.execute({ userId: 'user-1', eventId: event.id, tickets: 1 }),
    ).rejects.toThrow(EventAlreadyStartedError);
  });

  it('rejects an unknown event', async () => {
    await expect(
      bookTickets.execute({ userId: 'user-1', eventId: 'missing', tickets: 1 }),
    ).rejects.toThrow(EventNotFoundError);
  });
});
