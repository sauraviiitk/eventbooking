import type { BookingReader, BookingWriter } from './BookingRepository';
import type { EventReader } from './EventRepository';
import type { EventSeatReserver } from './EventSeatReserver';

/** The ports available inside one transaction. */
export interface TransactionalPorts {
  seats: EventSeatReserver;
  bookings: BookingWriter & Pick<BookingReader, 'findById'>;
  events: Pick<EventReader, 'findById'>;
}

/** Runs work atomically: if it throws, every change made through the ports is rolled back. */
export interface UnitOfWork {
  run<T>(work: (ports: TransactionalPorts) => Promise<T>): Promise<T>;
}
