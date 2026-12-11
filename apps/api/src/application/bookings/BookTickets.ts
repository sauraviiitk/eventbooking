import type { Clock } from '@/application/ports/Clock';
import type { UnitOfWork } from '@/application/ports/UnitOfWork';
import type { Booking } from '@/domain/booking/Booking';
import { TicketCount } from '@/domain/booking/TicketCount';
import { Money } from '@/domain/shared/Money';

export interface BookTicketsInput {
  userId: string;
  eventId: string;
  tickets: unknown;
}

export class BookTickets {
  constructor(
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(input: BookTicketsInput): Promise<Booking> {
    const tickets = TicketCount.of(input.tickets);
    const now = this.clock.now();

    return this.uow.run(async ({ seats, bookings }) => {
      const reservation = await seats.reserveSeats(input.eventId, tickets.value, now);
      if (!reservation) {
        throw new Error('Seats could not be reserved');
      }

      const unitPrice = Money.fromPaise(reservation.pricePaise);
      return bookings.create({
        userId: input.userId,
        eventId: input.eventId,
        tickets: tickets.value,
        unitPricePaise: unitPrice.paise,
        totalPricePaise: unitPrice.times(tickets.value).paise,
        bookedAt: now,
      });
    });
  }
}
