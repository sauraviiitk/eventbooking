import type {
  AddSeatsRequest,
  CreateEventRequest,
  EventDto,
  Paginated,
  UpdateEventRequest,
} from '@event-booking/contracts';
import type { EventsApiQuery } from '@/features/events/filters';
import { api } from '@/lib/api';

export const eventsApi = {
  /** Upcoming events, soonest first. */
  list: (page: number, limit: number) =>
    api.get<Paginated<EventDto>>('/events', { params: { page, limit } }).then((r) => r.data),
  search: (query: EventsApiQuery) =>
    api.get<Paginated<EventDto>>('/events/search', { params: query }).then((r) => r.data),
  create: (body: CreateEventRequest) => api.post<EventDto>('/events', body).then((r) => r.data),
  update: (id: string, body: UpdateEventRequest) =>
    api.put<EventDto>(`/events/${id}`, body).then((r) => r.data),
  remove: (id: string) => api.delete(`/events/${id}`).then(() => undefined),
  addSeats: (id: string, body: AddSeatsRequest) =>
    api.post<EventDto>(`/events/${id}/add-seats`, body).then((r) => r.data),
};
