import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { eventsApi } from '@/api/events';
import { type EventFilters, hasActiveFilters, toApiQuery } from './filters';

export const EVENTS_PAGE_SIZE = 12;

/** Query keys under ['events'] are invalidated after bookings and admin changes. */
export const eventsKeys = {
  all: ['events'] as const,
  page: (filters: EventFilters) => ['events', 'page', filters] as const,
};

export function useEvents(filters: EventFilters) {
  return useQuery({
    queryKey: eventsKeys.page(filters),
    queryFn: () =>
      hasActiveFilters(filters)
        ? eventsApi.search(toApiQuery(filters, EVENTS_PAGE_SIZE))
        : eventsApi.list(filters.page, EVENTS_PAGE_SIZE),
    // Keep the current page on screen while the next one loads.
    placeholderData: keepPreviousData,
  });
}
