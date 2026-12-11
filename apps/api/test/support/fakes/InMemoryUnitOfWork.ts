import type { TransactionalPorts, UnitOfWork } from '@/application/ports/UnitOfWork';
import type { InMemoryBookingRepository } from './InMemoryBookingRepository';
import type { InMemoryEventRepository } from './InMemoryEventRepository';

function restore<K, V>(target: Map<K, V>, snapshot: Map<K, V>): void {
  target.clear();
  for (const [key, value] of snapshot) target.set(key, value);
}

/** Snapshots both stores and puts them back if the work throws, like a rolled-back transaction. */
export class InMemoryUnitOfWork implements UnitOfWork {
  constructor(
    private readonly events: InMemoryEventRepository,
    private readonly bookings: InMemoryBookingRepository,
  ) {}

  async run<T>(work: (ports: TransactionalPorts) => Promise<T>): Promise<T> {
    const eventsBefore = structuredClone(this.events.events);
    const bookingsBefore = structuredClone(this.bookings.bookings);
    try {
      return await work({ seats: this.events, bookings: this.bookings, events: this.events });
    } catch (error) {
      restore(this.events.events, eventsBefore);
      restore(this.bookings.bookings, bookingsBefore);
      throw error;
    }
  }
}
