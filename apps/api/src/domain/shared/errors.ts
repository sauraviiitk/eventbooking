import { DomainError } from './DomainError';

export class InvalidMoneyError extends DomainError {
  readonly code = 'INVALID_MONEY';

  constructor(raw: string | number) {
    super(`"${raw}" is not a valid amount: use a non-negative value with at most 2 decimals`);
  }
}
