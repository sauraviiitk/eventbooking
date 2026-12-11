import type { Clock } from '@/application/ports/Clock';
import type { UnitOfWork } from '@/application/ports/UnitOfWork';
import type { Booking } from '@/domain/booking/Booking';
import {
  BookingAlreadyCancelledError,
  BookingNotFoundError,
  EventAlreadyStartedError,
  NotBookingOwnerError,
} from '@/domain/booking/errors';
import { hasStarted } from '@/domain/event/Event';

export interface CancelBookingInput {
  userId: string;
  bookingId: string;
}

export class CancelBooking {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute({ userId, bookingId }: CancelBookingInput): Promise<Booking> {
    const now = this.clock.now();

    return this.uow.run(async ({ bookings, seats, events }) => {
      const booking = await bookings.findById(bookingId);
      if (!booking) throw new BookingNotFoundError(bookingId);
      if (booking.userId !== userId) throw new NotBookingOwnerError(bookingId);
      if (booking.status === 'CANCELLED') throw new BookingAlreadyCancelledError(bookingId);

      const event = await events.findById(booking.eventId);
      if (event && hasStarted(event, now)) throw new EventAlreadyStartedError(event.id);

      // The conditional update settles a race between two cancellations of the same booking.
      const cancelled = await bookings.markCancelled(booking.id, now);
      if (!cancelled) throw new BookingAlreadyCancelledError(bookingId);

      await seats.releaseSeats(booking.eventId, booking.tickets);
      return cancelled;
    });
  }
}
