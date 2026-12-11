import type { BookingDto, EventDto } from '@event-booking/contracts';

let sequence = 0;
const nextId = () => `00000000-0000-4000-8000-${String((sequence += 1)).padStart(12, '0')}`;

/** A future concert; override any field. */
export function anEvent(overrides: Partial<EventDto> = {}): EventDto {
  return {
    id: nextId(),
    code: 'COLDPLAY-MUM',
    name: 'Coldplay: Music of the Spheres',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'CONCERT',
    startsAt: '2030-01-24T14:00:00.000Z',
    price: '4999.00',
    pricePaise: 499_900,
    seatsAvailable: 400,
    ...overrides,
  };
}

/** A confirmed booking of two tickets for anEvent(); override any field. */
export function aBooking(overrides: Partial<BookingDto> = {}): BookingDto {
  const event = anEvent();
  return {
    id: nextId(),
    eventId: event.id,
    tickets: 2,
    unitPrice: '4999.00',
    unitPricePaise: 499_900,
    totalPrice: '9998.00',
    totalPricePaise: 999_800,
    status: 'CONFIRMED',
    bookedAt: '2029-12-11T10:50:00.000Z',
    cancelledAt: null,
    event: {
      id: event.id,
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAt: event.startsAt,
    },
    ...overrides,
  };
}
