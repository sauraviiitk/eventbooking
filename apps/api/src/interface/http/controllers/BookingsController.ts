import type { BookTicketsRequest } from '@event-booking/contracts';
import type { Request, RequestHandler } from 'express';
import type { BookTickets } from '@/application/bookings/BookTickets';
import type { CancelBooking } from '@/application/bookings/CancelBooking';
import type { ListMyBookings } from '@/application/bookings/ListMyBookings';
import type { PageRequest } from '@/application/shared/Page';
import { HttpError } from '../HttpError';
import { validated } from '../middleware/validate';
import { toBookingDto, toBookingWithEventDto, toPage } from '../presenters';

export interface BookingUseCases {
  book: BookTickets;
  listMine: ListMyBookings;
  cancel: CancelBooking;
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

  listMine: RequestHandler = async (req, res) => {
    const page = await this.useCases.listMine.execute({
      userId: callerId(req),
      ...validated<PageRequest>(req, 'query'),
    });
    res.json(toPage(page, toBookingWithEventDto));
  };

  cancel: RequestHandler = async (req, res) => {
    const { id } = validated<{ id: string }>(req, 'params');
    const booking = await this.useCases.cancel.execute({ userId: callerId(req), bookingId: id });
    res.json(toBookingDto(booking));
  };
}
