import { beforeEach, describe, expect, it } from 'vitest';
import { BookTickets } from '@/application/bookings/BookTickets';
import { CancelBooking } from '@/application/bookings/CancelBooking';
import type { Booking } from '@/domain/booking/Booking';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  NotBookingOwnerError,
} from '@/domain/booking/errors';
import type { Event } from '@/domain/event/Event';
import { anEvent } from '@test/support/builders/EventBuilder';
import { InMemoryBookingRepository } from '@test/support/fakes/InMemoryBookingRepository';
import { InMemoryEventRepository } from '@test/support/fakes/InMemoryEventRepository';
import { InMemoryUnitOfWork } from '@test/support/fakes/InMemoryUnitOfWork';
import { FixedClock } from '@test/support/FixedClock';
import { duration } from '@test/support/time';

describe('CancelBooking', () => {
  let events: InMemoryEventRepository;
  let bookings: InMemoryBookingRepository;
  let clock: FixedClock;
  let cancelBooking: CancelBooking;
  let event: Event;
  let booking: Booking;

  beforeEach(async () => {
    events = new InMemoryEventRepository();
    bookings = new InMemoryBookingRepository(events);
    clock = new FixedClock();
    const uow = new InMemoryUnitOfWork(events, bookings);
    cancelBooking = new CancelBooking(uow, clock);
    event = await events.create(anEvent().withSeats(10).startingIn('2d').build());
    booking = await new BookTickets(uow, clock).execute({
      userId: 'user-1',
      eventId: event.id,
      tickets: 4,
    });
    clock.advance(duration('1h'));
  });

  const seatsLeft = async () => (await events.findById(event.id))?.seatsAvailable;
  const statusOf = (id: string) => bookings.bookings.get(id)?.status;

  it('marks the booking CANCELLED at the current time and keeps the price snapshot', async () => {
    const cancelled = await cancelBooking.execute({ userId: 'user-1', bookingId: booking.id });

    expect(cancelled).toEqual({ ...booking, status: 'CANCELLED', cancelledAt: clock.now() });
    expect(statusOf(booking.id)).toBe('CANCELLED');
  });

  it('gives the tickets back to the event', async () => {
    expect(await seatsLeft()).toBe(6);

    await cancelBooking.execute({ userId: 'user-1', bookingId: booking.id });

    expect(await seatsLeft()).toBe(10);
  });

  it('rejects an unknown booking', async () => {
    await expect(cancelBooking.execute({ userId: 'user-1', bookingId: 'missing' })).rejects.toThrow(
      BookingNotFoundError,
    );
  });

  it("refuses to cancel another user's booking and changes nothing", async () => {
    await expect(
      cancelBooking.execute({ userId: 'intruder', bookingId: booking.id }),
    ).rejects.toThrow(NotBookingOwnerError);
    expect(statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(6);
  });

  it('refuses a second cancellation so seats are only returned once', async () => {
    await cancelBooking.execute({ userId: 'user-1', bookingId: booking.id });

    await expect(
      cancelBooking.execute({ userId: 'user-1', bookingId: booking.id }),
    ).rejects.toThrow(BookingAlreadyCancelledError);
    expect(await seatsLeft()).toBe(10);
  });

  it('refuses once the event has started', async () => {
    clock.set(event.startsAt);

    await expect(
      cancelBooking.execute({ userId: 'user-1', bookingId: booking.id }),
    ).rejects.toThrow(EventAlreadyStartedError);
    expect(statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(6);
  });

  it('still allows cancelling just before the start', async () => {
    clock.set(new Date(event.startsAt.getTime() - 1));

    await expect(
      cancelBooking.execute({ userId: 'user-1', bookingId: booking.id }),
    ).resolves.toMatchObject({ status: 'CANCELLED' });
  });
});
