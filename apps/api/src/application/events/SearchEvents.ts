import type { Clock } from '@/application/ports/Clock';
import type { EventReader, EventSearchCriteria } from '@/application/ports/EventRepository';
import type { Page, PageRequest } from '@/application/shared/Page';
import type { Category } from '@/domain/event/Category';
import type { Event } from '@/domain/event/Event';
import { InvalidSearchFilterError } from '@/domain/event/errors';
import { Money } from '@/domain/shared/Money';

export interface SearchEventsInput extends PageRequest {
  q?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  /** Rupees, e.g. "500" or "499.50". */
  minPrice?: string;
  maxPrice?: string;
}

export class SearchEvents {
  constructor(
    private readonly events: Pick<EventReader, 'search'>,
    private readonly clock: Clock,
  ) {}

  async execute(input: SearchEventsInput): Promise<Page<Event>> {
    const criteria = this.toCriteria(input);
    return this.events.search({
      ...criteria,
      page: input.page,
      limit: input.limit,
      now: this.clock.now(),
    });
  }

  private toCriteria(input: SearchEventsInput): EventSearchCriteria {
    const minPricePaise = input.minPrice ? Money.fromRupees(input.minPrice).paise : undefined;
    const maxPricePaise = input.maxPrice ? Money.fromRupees(input.maxPrice).paise : undefined;

    if (
      minPricePaise !== undefined &&
      maxPricePaise !== undefined &&
      minPricePaise > maxPricePaise
    ) {
      throw new InvalidSearchFilterError('minPrice cannot be greater than maxPrice', {
        minPrice: input.minPrice,
        maxPrice: input.maxPrice,
      });
    }
    if (input.from && input.to && input.from > input.to) {
      throw new InvalidSearchFilterError('from cannot be after to', {
        from: input.from.toISOString(),
        to: input.to.toISOString(),
      });
    }

    return {
      name: input.q?.trim() || undefined,
      venue: input.venue?.trim() || undefined,
      category: input.category,
      from: input.from,
      to: input.to,
      minPricePaise,
      maxPricePaise,
    };
  }
}
