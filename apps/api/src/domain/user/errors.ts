import { DomainError } from '../shared/DomainError';

export class InvalidEmailError extends DomainError {
  readonly code = 'INVALID_EMAIL';

  constructor(raw: string) {
    super(`"${raw}" is not a valid email address`);
  }
}
