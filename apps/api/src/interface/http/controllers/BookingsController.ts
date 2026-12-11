import type { BookTicketsRequest } from '@event-booking/contracts';
import type { Request, RequestHandler } from 'express';
import type { BookTickets } from '@/application/bookings/BookTickets';
import { HttpError } from '../HttpError';
import { validated } from '../middleware/validate';
import { toBookingDto } from '../presenters';

export interface BookingUseCases {
  book: BookTickets;
}

function callerId(req: Request): string {
  if (!req.auth) throw HttpError.unauthenticated();
  return req.auth.userId;
}

export class BookingsController {
  constructor(private readonly useCases: BookingUseCases) {}

  book: RequestHandler = async (req, res) => {
    const { id } = validated<{ id: string }>(req, 'params');
    const { tickets } = validated<BookTicketsRequest>(req, 'body');
    const booking = await this.useCases.book.execute({
      userId: callerId(req),
      eventId: id,
      tickets,
    });
    res.status(201).json(toBookingDto(booking));
  };
}
