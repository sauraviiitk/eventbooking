import type { Category } from './Category';

export interface Event {
  readonly id: string;
  /** Normalised upper-case code (see EventCode). */
  readonly code: string;
  readonly name: string;
  readonly venue: string;
  readonly category: Category;
  readonly startsAt: Date;
  readonly pricePaise: number;
  readonly seatsAvailable: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** An event that starts exactly now counts as started: it can no longer be booked or cancelled. */
export function hasStarted(event: Pick<Event, 'startsAt'>, now: Date): boolean {
  return event.startsAt.getTime() <= now.getTime();
}
