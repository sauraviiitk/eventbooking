import { DomainError } from '../shared/DomainError';

export class InvalidTicketCountError extends DomainError {
  readonly code = 'INVALID_TICKET_COUNT';

  constructor(raw: unknown) {
    super('Tickets must be a whole number of at least 1', { tickets: String(raw) });
  }
}
