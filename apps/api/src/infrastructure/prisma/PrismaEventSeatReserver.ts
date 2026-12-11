import type {
  EventSeatAdder,
  EventSeatReserver,
  SeatReservation,
} from '@/application/ports/EventSeatReserver';
import type { Event } from '@/domain/event/Event';
import { type DbClient, isRecordNotFound } from './client';
import { toDomainEvent } from './PrismaEventRepository';

interface ReservedRow {
  price_paise: number;
  seats_available: number;
}

export class PrismaEventSeatReserver implements EventSeatReserver, EventSeatAdder {
  constructor(private readonly db: DbClient) {}

  /**
   * One conditional UPDATE: the check and the decrement happen in a single statement, and
   * Postgres row locking makes concurrent reservations queue on the row and re-check the
   * condition against the committed seat count. A read-then-write in JavaScript would let two
   * requests both see the last seat. Raw SQL is used only here.
   */
  async reserveSeats(eventId: string, tickets: number, now: Date): Promise<SeatReservation | null> {
    const rows = await this.db.$queryRaw<ReservedRow[]>`
      UPDATE events
      SET seats_available = seats_available - ${tickets}, updated_at = now()
      WHERE id = ${eventId}::uuid
        AND seats_available >= ${tickets}
        AND starts_at > ${now}
      RETURNING price_paise, seats_available`;

    const [row] = rows;
    return row ? { pricePaise: row.price_paise, seatsAvailable: row.seats_available } : null;
  }

  async addSeats(eventId: string, seats: number): Promise<Event | null> {
    try {
      const row = await this.db.event.update({
        where: { id: eventId },
        data: { seatsAvailable: { increment: seats } },
      });
      return toDomainEvent(row);
    } catch (error) {
      if (isRecordNotFound(error)) return null;
      throw error;
    }
  }

  async releaseSeats(eventId: string, tickets: number): Promise<void> {
    // An increment expression, not a computed value, so concurrent releases cannot lose updates.
    await this.db.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: tickets } },
    });
  }
}
