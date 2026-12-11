import type { Booking } from '@/domain/booking/Booking';

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  unitPricePaise: number;
  totalPricePaise: number;
  bookedAt: Date;
}

export interface BookingWriter {
  create(booking: NewBooking): Promise<Booking>;
}
