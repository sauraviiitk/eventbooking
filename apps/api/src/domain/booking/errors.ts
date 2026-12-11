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
