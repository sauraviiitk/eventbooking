import { randomUUID } from 'node:crypto';
import type {
  BookingReader,
  BookingWithEvent,
  BookingWriter,
  NewBooking,
} from '@/application/ports/BookingRepository';
import type { Page, PageRequest } from '@/application/shared/Page';
import type { Booking } from '@/domain/booking/Booking';
import type { InMemoryEventRepository } from './InMemoryEventRepository';

export class InMemoryBookingRepository implements BookingReader, BookingWriter {
  readonly bookings = new Map<string, Booking>();

  /** Reads event summaries from the same store the bookings point at. */
  constructor(private readonly events: InMemoryEventRepository) {}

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

  async findById(id: string): Promise<Booking | null> {
    return this.bookings.get(id) ?? null;
  }

  async markCancelled(id: string, at: Date): Promise<Booking | null> {
    const booking = this.bookings.get(id);
    if (booking?.status !== 'CONFIRMED') return null;
    const cancelled: Booking = { ...booking, status: 'CANCELLED', cancelledAt: at };
    this.bookings.set(id, cancelled);
    return cancelled;
  }

  async listByUser(userId: string, { page, limit }: PageRequest): Promise<Page<BookingWithEvent>> {
    const mine = this.all()
      .filter((booking) => booking.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime());
    const data = mine.slice((page - 1) * limit, page * limit).map((booking) => {
      const event = this.events.events.get(booking.eventId);
      if (!event) throw new Error(`Booking ${booking.id} points at a missing event`);
      const { id, code, name, venue, category, startsAt } = event;
      return { ...booking, event: { id, code, name, venue, category, startsAt } };
    });
    return { data, page, limit, total: mine.length };
  }

  all(): Booking[] {
    return [...this.bookings.values()];
  }
}
