import type { Booking as BookingRow, Event as EventRow } from '@prisma/client';
import type {
  BookingReader,
  BookingWithEvent,
  BookingWriter,
  NewBooking,
} from '@/application/ports/BookingRepository';
import type { Page, PageRequest } from '@/application/shared/Page';
import type { Booking } from '@/domain/booking/Booking';
import type { DbClient } from './client';

const EVENT_SUMMARY = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
} as const;

type EventSummaryRow = Pick<EventRow, keyof typeof EVENT_SUMMARY>;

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

function toBookingWithEvent(row: BookingRow & { event: EventSummaryRow }): BookingWithEvent {
  return { ...toDomainBooking(row), event: { ...row.event } };
}

export class PrismaBookingRepository implements BookingReader, BookingWriter {
  constructor(private readonly db: DbClient) {}

  async create(input: NewBooking): Promise<Booking> {
    const row = await this.db.booking.create({ data: input });
    return toDomainBooking(row);
  }

  async findById(id: string): Promise<Booking | null> {
    const row = await this.db.booking.findUnique({ where: { id } });
    return row ? toDomainBooking(row) : null;
  }

  async markCancelled(id: string, at: Date): Promise<Booking | null> {
    // Conditional on CONFIRMED, so of two concurrent cancellations only one updates a row.
    const { count } = await this.db.booking.updateMany({
      where: { id, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: at },
    });
    return count === 0 ? null : this.findById(id);
  }

  async listByUser(userId: string, { page, limit }: PageRequest): Promise<Page<BookingWithEvent>> {
    const where = { userId };
    const [rows, total] = await Promise.all([
      this.db.booking.findMany({
        where,
        orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
        include: { event: { select: EVENT_SUMMARY } },
      }),
      this.db.booking.count({ where }),
    ]);
    return { data: rows.map(toBookingWithEvent), page, limit, total };
  }
}
