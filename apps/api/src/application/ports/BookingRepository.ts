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
  /** The user's bookings, newest first, each with a summary of its event. */
  listByUser(userId: string, page: PageRequest): Promise<Page<BookingWithEvent>>;
}

export interface BookingWriter {
  create(booking: NewBooking): Promise<Booking>;
}
