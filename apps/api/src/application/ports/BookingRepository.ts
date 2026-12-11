import type { Page, PageRequest } from '@/application/shared/Page';
import type { Booking } from '@/domain/booking/Booking';
import type { Event } from '@/domain/event/Event';

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  unitPricePaise: number;
  totalPricePaise: number;
  bookedAt: Date;
}

export type EventSummary = Pick<Event, 'id' | 'code' | 'name' | 'venue' | 'category' | 'startsAt'>;

export interface BookingWithEvent extends Booking {
  readonly event: EventSummary;
}

export interface BookingReader {
  findById(id: string): Promise<Booking | null>;
  /** The user's bookings, newest first, each with a summary of its event. */
  listByUser(userId: string, page: PageRequest): Promise<Page<BookingWithEvent>>;
}

export interface BookingWriter {
  create(booking: NewBooking): Promise<Booking>;
  /**
   * Cancels the booking only if it is still CONFIRMED, in one atomic step.
   * Returns null when it was not confirmed, so two cancellations never both succeed.
   */
  markCancelled(id: string, at: Date): Promise<Booking | null>;
}
