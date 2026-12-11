import type { Clock } from '@/application/ports/Clock';

/** A fixed "now" shared by the clock and the builders, so time-based rules are deterministic. */
export const FIXED_NOW = new Date('2030-01-15T10:00:00.000Z');

export class FixedClock implements Clock {
  private current: Date;

  constructor(now: Date = FIXED_NOW) {
    this.current = new Date(now);
  }

  now(): Date {
    return new Date(this.current);
  }

  set(now: Date): void {
    this.current = new Date(now);
  }

  advance(ms: number): void {
    this.current = new Date(this.current.getTime() + ms);
  }
}
