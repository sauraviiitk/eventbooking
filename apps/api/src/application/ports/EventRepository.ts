import type { Category } from '@/domain/event/Category';
import type { Event } from '@/domain/event/Event';
import type { EventCode } from '@/domain/event/EventCode';
import type { Page, PageRequest } from '@/application/shared/Page';

export interface NewEvent {
  code: EventCode;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  pricePaise: number;
  seatsAvailable: number;
}

/** Seat counts are deliberately absent: they change only through add-seats, booking and cancel. */
export type EventDetailsChanges = Partial<Omit<NewEvent, 'seatsAvailable'>>;

export interface UpcomingEventsQuery extends PageRequest {
  now: Date;
}

/** All filters are optional and combine with AND; only upcoming events are ever returned. */
export interface EventSearchCriteria {
  name?: string;
  venue?: string;
  category?: Category;
  from?: Date;
  to?: Date;
  minPricePaise?: number;
  maxPricePaise?: number;
}

export interface EventSearchQuery extends EventSearchCriteria, UpcomingEventsQuery {}

export type DeleteEventResult = 'deleted' | 'not_found' | 'has_bookings';

/** Read side, split from writes so use cases depend only on what they use. */
export interface EventReader {
  findById(id: string): Promise<Event | null>;
  findByCode(code: EventCode): Promise<Event | null>;
  /** Events starting after `now`, soonest first. */
  listUpcoming(query: UpcomingEventsQuery): Promise<Page<Event>>;
  /** Upcoming events matching every given filter, soonest first. */
  search(query: EventSearchQuery): Promise<Page<Event>>;
}

export interface EventWriter {
  /** Throws DuplicateEventCodeError if the code is taken (the store is the final guard). */
  create(event: NewEvent): Promise<Event>;
  /** Returns null when no event has this id. Throws DuplicateEventCodeError on a code clash. */
  update(id: string, changes: EventDetailsChanges): Promise<Event | null>;
  /** Refuses (atomically) to delete an event that still has confirmed bookings. */
  delete(id: string): Promise<DeleteEventResult>;
}
