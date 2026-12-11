import { randomUUID } from 'node:crypto';
import type { BookingWriter, NewBooking } from '@/application/ports/BookingRepository';
import type { Booking } from '@/domain/booking/Booking';

export class InMemoryBookingRepository implements BookingWriter {
  readonly bookings = new Map<string, Booking>();

  async create(input: NewBooking): Promise<Booking> {
    const booking: Booking = {
      ...input,
      id: randomUUID(),
      status: 'CONFIRMED',
      cancelledAt: null,
    };
    this.bookings.set(booking.id, booking);
    return booking;
  }

  all(): Booking[] {
    return [...this.bookings.values()];
  }
}
