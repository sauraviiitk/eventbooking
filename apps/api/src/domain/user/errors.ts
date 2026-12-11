import { DomainError } from '../shared/DomainError';

export class InvalidEmailError extends DomainError {
  readonly code = 'INVALID_EMAIL';

  constructor(raw: string) {
    super(`"${raw}" is not a valid email address`);
  }
}

export class EmailAlreadyRegisteredError extends DomainError {
  readonly code = 'EMAIL_TAKEN';

  constructor(email: string) {
    super('An account with this email already exists', { email });
  }
}

/** Deliberately identical for unknown email and wrong password, to prevent account enumeration. */
export class InvalidCredentialsError extends DomainError {
  readonly code = 'INVALID_CREDENTIALS';

  constructor() {
    super('Invalid email or password');
  }
}
