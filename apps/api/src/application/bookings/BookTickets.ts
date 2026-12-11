import type { Clock } from '@/application/ports/Clock';
import type { UnitOfWork } from '@/application/ports/UnitOfWork';
import type { Booking } from '@/domain/booking/Booking';
import { EventAlreadyStartedError, SeatsUnavailableError } from '@/domain/booking/errors';
import { TicketCount } from '@/domain/booking/TicketCount';
import { hasStarted } from '@/domain/event/Event';
import { EventNotFoundError } from '@/domain/event/errors';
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

    return this.uow.run(async ({ seats, bookings, events }) => {
      const reservation = await seats.reserveSeats(input.eventId, tickets.value, now);
      if (!reservation) {
        // The atomic reservation failed; look up why, only to report the right error.
        const event = await events.findById(input.eventId);
        if (!event) throw new EventNotFoundError(input.eventId);
        if (hasStarted(event, now)) throw new EventAlreadyStartedError(event.id);
        throw new SeatsUnavailableError(tickets.value, event.seatsAvailable);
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
