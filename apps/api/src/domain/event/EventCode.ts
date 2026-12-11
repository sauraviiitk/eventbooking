import { InvalidEventCodeError } from './errors';

/** 3–20 characters of A–Z, 0–9 and hyphens, starting with a letter or digit. */
const CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,19}$/;

/** A human-friendly unique event identifier, normalised to upper case so uniqueness ignores case. */
export class EventCode {
  private constructor(readonly value: string) {}

  static of(raw: string): EventCode {
    const normalised = raw.trim().toUpperCase();
    if (!CODE_PATTERN.test(normalised)) {
      throw new InvalidEventCodeError(raw);
    }
    return new EventCode(normalised);
  }

  equals(other: EventCode): boolean {
    return this.value === other.value;
  }
}
