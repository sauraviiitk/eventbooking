import { DomainError } from '../shared/DomainError';

export class InvalidEventCodeError extends DomainError {
  readonly code = 'INVALID_EVENT_CODE';

  constructor(raw: string) {
    super(
      `"${raw}" is not a valid event code: use 3-20 letters, digits or hyphens, starting with a letter or digit`,
    );
  }
}
