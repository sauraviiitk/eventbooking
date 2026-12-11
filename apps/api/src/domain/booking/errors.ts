import { DomainError } from '../shared/DomainError';

export class InvalidTicketCountError extends DomainError {
  readonly code = 'INVALID_TICKET_COUNT';

  constructor(raw: unknown) {
    super('Tickets must be a whole number of at least 1', { tickets: String(raw) });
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
