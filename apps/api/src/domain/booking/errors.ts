import { DomainError } from '../shared/DomainError';

export class InvalidTicketCountError extends DomainError {
  readonly code = 'INVALID_TICKET_COUNT';

  constructor(raw: unknown) {
    super('Tickets must be a whole number of at least 1', { tickets: String(raw) });
  }
}

/** Bookings and cancellations close once the event starts. */
export class EventAlreadyStartedError extends DomainError {
  readonly code = 'EVENT_ALREADY_STARTED';

  constructor(eventId: string) {
    super('This event has already started', { eventId });
  }
}

export class SeatsUnavailableError extends DomainError {
  readonly code = 'SEATS_UNAVAILABLE';

  constructor(requested: number, available: number) {
    super(
      available === 0
        ? 'This event is sold out'
        : `Only ${available} seat${available === 1 ? '' : 's'} left`,
      { requested, available },
    );
  }
}

export class BookingNotFoundError extends DomainError {
  readonly code = 'BOOKING_NOT_FOUND';

  constructor(bookingId: string) {
    super('Booking not found', { bookingId });
  }
}

export class NotBookingOwnerError extends DomainError {
  readonly code = 'NOT_BOOKING_OWNER';

  constructor(bookingId: string) {
    super('You can only cancel your own bookings', { bookingId });
  }
}

export class BookingAlreadyCancelledError extends DomainError {
  readonly code = 'BOOKING_ALREADY_CANCELLED';

  constructor(bookingId: string) {
    super('This booking is already cancelled', { bookingId });
  }
}
