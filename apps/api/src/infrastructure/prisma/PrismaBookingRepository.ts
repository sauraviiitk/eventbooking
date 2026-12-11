import type { Booking as BookingRow } from '@prisma/client';
import type { BookingWriter, NewBooking } from '@/application/ports/BookingRepository';
import type { Booking } from '@/domain/booking/Booking';
import type { DbClient } from './client';

export function toDomainBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: row.tickets,
    unitPricePaise: row.unitPricePaise,
    totalPricePaise: row.totalPricePaise,
    status: row.status,
    bookedAt: row.bookedAt,
    cancelledAt: row.cancelledAt,
  };
}

export class PrismaBookingRepository implements BookingWriter {
  constructor(private readonly db: DbClient) {}

  async create(input: NewBooking): Promise<Booking> {
    const row = await this.db.booking.create({ data: input });
    return toDomainBooking(row);
  }
}
