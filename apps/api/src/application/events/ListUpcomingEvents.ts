import type { Clock } from '@/application/ports/Clock';
import type { EventReader } from '@/application/ports/EventRepository';
import type { Page, PageRequest } from '@/application/shared/Page';
import type { Event } from '@/domain/event/Event';

export class ListUpcomingEvents {
  constructor(
    private readonly events: Pick<EventReader, 'listUpcoming'>,
    private readonly clock: Clock,
  ) {}

  execute(request: PageRequest): Promise<Page<Event>> {
    return this.events.listUpcoming({ ...request, now: this.clock.now() });
  }
}
