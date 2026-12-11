import { DomainError } from '../shared/DomainError';

export class InvalidEventCodeError extends DomainError {
  readonly code = 'INVALID_EVENT_CODE';

  constructor(raw: string) {
    super(
      `"${raw}" is not a valid event code: use 3-20 letters, digits or hyphens, starting with a letter or digit`,
    );
  }
}

export class EventNotFoundError extends DomainError {
  readonly code = 'EVENT_NOT_FOUND';

  constructor(eventId: string) {
    super('Event not found', { eventId });
  }
}

/** Deleting would destroy customer booking records; see docs/adr for the delete policy. */
export class EventHasBookingsError extends DomainError {
  readonly code = 'EVENT_HAS_BOOKINGS';

  constructor(eventId: string) {
    super('This event has confirmed bookings and cannot be deleted', { eventId });
  }
}

export class DuplicateEventCodeError extends DomainError {
  readonly code = 'DUPLICATE_EVENT_CODE';

  constructor(eventCode: string) {
    super(`An event with code ${eventCode} already exists`, { eventCode });
  }
}

export class EventInPastError extends DomainError {
  readonly code = 'EVENT_IN_PAST';

  constructor(startsAt: Date) {
    super('An event must start in the future', { startsAt: startsAt.toISOString() });
  }
}

export class InvalidSeatCountError extends DomainError {
  readonly code = 'INVALID_SEAT_COUNT';

  constructor(seats: number) {
    super(`Seat count must be a whole number of at least zero, got ${seats}`, { seats });
  }
}

export class InvalidSeatIncrementError extends DomainError {
  readonly code = 'INVALID_SEAT_INCREMENT';

  constructor(seats: unknown) {
    super('Seats to add must be a whole number of at least 1', { seats: String(seats) });
  }
}

export class InvalidSearchFilterError extends DomainError {
  readonly code = 'INVALID_SEARCH_FILTER';

  constructor(message: string, details: Record<string, unknown> = {}) {
    super(message, details);
  }
}
