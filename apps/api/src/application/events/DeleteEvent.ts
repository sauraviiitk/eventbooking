import type { EventWriter } from '@/application/ports/EventRepository';
import { EventHasBookingsError, EventNotFoundError } from '@/domain/event/errors';

export class DeleteEvent {
  constructor(private readonly events: Pick<EventWriter, 'delete'>) {}

  async execute(id: string): Promise<void> {
    const result = await this.events.delete(id);
    if (result === 'not_found') throw new EventNotFoundError(id);
    if (result === 'has_bookings') throw new EventHasBookingsError(id);
  }
}
