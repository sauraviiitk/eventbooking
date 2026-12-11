import type { BookingReader, BookingWithEvent } from '@/application/ports/BookingRepository';
import type { Page, PageRequest } from '@/application/shared/Page';

export interface ListMyBookingsInput extends PageRequest {
  userId: string;
}

export class ListMyBookings {
  constructor(private readonly bookings: Pick<BookingReader, 'listByUser'>) {}

  execute({ userId, page, limit }: ListMyBookingsInput): Promise<Page<BookingWithEvent>> {
    return this.bookings.listByUser(userId, { page, limit });
  }
}
