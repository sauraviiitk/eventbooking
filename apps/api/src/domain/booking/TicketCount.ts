import { InvalidTicketCountError } from './errors';

/** The number of tickets in one booking: always a whole number of at least one. */
export class TicketCount {
  private constructor(readonly value: number) {}

  static of(raw: unknown): TicketCount {
    if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1) {
      throw new InvalidTicketCountError(raw);
    }
    return new TicketCount(raw);
  }
}
