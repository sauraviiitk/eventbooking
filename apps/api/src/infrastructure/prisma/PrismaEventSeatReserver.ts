import type { EventSeatReserver, SeatReservation } from '@/application/ports/EventSeatReserver';
import type { DbClient } from './client';

export class PrismaEventSeatReserver implements EventSeatReserver {
  constructor(private readonly db: DbClient) {}

  async reserveSeats(eventId: string, tickets: number, now: Date): Promise<SeatReservation | null> {
    const event = await this.db.event.findUnique({ where: { id: eventId } });
    if (!event || event.startsAt <= now || event.seatsAvailable < tickets) {
      return null;
    }

    const updated = await this.db.event.update({
      where: { id: eventId },
      data: { seatsAvailable: event.seatsAvailable - tickets },
    });
    return { pricePaise: updated.pricePaise, seatsAvailable: updated.seatsAvailable };
  }

  async releaseSeats(eventId: string, tickets: number): Promise<void> {
    await this.db.event.update({
      where: { id: eventId },
      data: { seatsAvailable: { increment: tickets } },
    });
  }
}
