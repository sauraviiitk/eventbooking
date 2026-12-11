import { z } from 'zod';
import type { CategoryDto } from './events';

export const bookTicketsRequestSchema = z.object({
  tickets: z
    .number({ invalid_type_error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'Book at least 1 ticket'),
});
export type BookTicketsRequest = z.infer<typeof bookTicketsRequestSchema>;

export const addSeatsRequestSchema = z.object({
  seats: z
    .number({ invalid_type_error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .positive('Seats to add must be at least 1'),
});
export type AddSeatsRequest = z.infer<typeof addSeatsRequestSchema>;

export const bookingStatusSchema = z.enum(['CONFIRMED', 'CANCELLED']);
export type BookingStatusDto = z.infer<typeof bookingStatusSchema>;

export interface EventSummaryDto {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: CategoryDto;
  startsAt: string;
}

export interface BookingDto {
  id: string;
  eventId: string;
  tickets: number;
  /** Price per ticket when booked, as a rupee string. */
  unitPrice: string;
  unitPricePaise: number;
  totalPrice: string;
  totalPricePaise: number;
  status: BookingStatusDto;
  bookedAt: string;
  cancelledAt: string | null;
  /** Present on GET /bookings/me. */
  event?: EventSummaryDto;
}
