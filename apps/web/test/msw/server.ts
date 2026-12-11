import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

const emptyPage = (limit: number) => HttpResponse.json({ data: [], page: 1, limit, total: 0 });

/**
 * Read endpoints answer with an empty page by default, so a page that starts loading after a
 * redirect does not fail the test. Tests replace these and add writes with server.use(...).
 */
export const defaultHandlers = [
  http.get('*/api/events', () => emptyPage(12)),
  http.get('*/api/events/search', () => emptyPage(12)),
  http.get('*/api/bookings/me', () => emptyPage(20)),
];

export const server = setupServer(...defaultHandlers);
