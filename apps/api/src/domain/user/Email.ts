import { InvalidEmailError } from './errors';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An email address, always stored trimmed and lower-cased so uniqueness is case-insensitive. */
export class Email {
  private constructor(readonly value: string) {}

  static of(raw: string): Email {
    const normalised = raw.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalised)) {
      throw new InvalidEmailError(raw);
    }
    return new Email(normalised);
  }

  equals(other: Email): boolean {
    return this.value === other.value;
  }
}
