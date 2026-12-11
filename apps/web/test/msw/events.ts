import type { EventDto, Paginated } from '@event-booking/contracts';
import { http, HttpResponse } from 'msw';

export const page = (data: EventDto[], extra: Partial<Paginated<EventDto>> = {}) => ({
  data,
  page: 1,
  limit: 12,
  total: data.length,
  ...extra,
});

/** Serves the same page for both events endpoints and records each request's URL. */
export function eventsHandlers(
  response: Paginated<EventDto> | (() => Response | Promise<Response>),
) {
  const requests: URL[] = [];
  const respond = async ({ request }: { request: Request }) => {
    requests.push(new URL(request.url));
    return typeof response === 'function' ? response() : HttpResponse.json(response);
  };
  return {
    requests,
    handlers: [http.get('*/api/events', respond), http.get('*/api/events/search', respond)],
  };
}
