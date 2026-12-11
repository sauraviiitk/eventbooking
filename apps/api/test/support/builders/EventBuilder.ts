import type { NewEvent } from '@/application/ports/EventRepository';
import type { Category } from '@/domain/event/Category';
import { EventCode } from '@/domain/event/EventCode';
import { FIXED_NOW } from '../FixedClock';
import { shift } from '../time';

let sequence = 0;

/** anEvent().startingIn('2h').withSeats(5).build() — readable test data without copy-pasted literals. */
export class EventBuilder {
  private props: NewEvent;

  constructor() {
    sequence += 1;
    this.props = {
      code: EventCode.of(`EVT-${String(sequence).padStart(4, '0')}`),
      name: `Sample Event ${sequence}`,
      venue: 'City Arena',
      category: 'CONCERT',
      startsAt: shift(FIXED_NOW, '7d'),
      pricePaise: 50_000,
      seatsAvailable: 100,
    };
  }

  withCode(code: string): this {
    this.props.code = EventCode.of(code);
    return this;
  }

  named(name: string): this {
    this.props.name = name;
    return this;
  }

  at(venue: string): this {
    this.props.venue = venue;
    return this;
  }

  inCategory(category: Category): this {
    this.props.category = category;
    return this;
  }

  /** Relative to `from` (default FIXED_NOW): '2h', '-1m', '3d'… */
  startingIn(offset: string, from: Date = FIXED_NOW): this {
    this.props.startsAt = shift(from, offset);
    return this;
  }

  startingAt(date: Date): this {
    this.props.startsAt = date;
    return this;
  }

  pricedAtPaise(paise: number): this {
    this.props.pricePaise = paise;
    return this;
  }

  withSeats(seats: number): this {
    this.props.seatsAvailable = seats;
    return this;
  }

  build(): NewEvent {
    return { ...this.props };
  }
}

export const anEvent = (): EventBuilder => new EventBuilder();
