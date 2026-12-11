import type { BookingDto, Paginated } from '@event-booking/contracts';
import { api } from '@/lib/api';

export const bookingsApi = {
  book: (eventId: string, tickets: number) =>
    api.post<BookingDto>(`/events/${eventId}/book`, { tickets }).then((r) => r.data),
  mine: (page: number, limit: number) =>
    api.get<Paginated<BookingDto>>('/bookings/me', { params: { page, limit } }).then((r) => r.data),
  cancel: (bookingId: string) =>
    api.post<BookingDto>(`/bookings/${bookingId}/cancel`).then((r) => r.data),
};

export const bookingsKeys = {
  all: ['bookings'] as const,
  mine: (page: number) => ['bookings', 'mine', page] as const,
};
