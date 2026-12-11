export const BookingStatus = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
} as const;

export type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];

export interface Booking {
  readonly id: string;
  readonly userId: string;
  readonly eventId: string;
  readonly tickets: number;
  /** Snapshot of the event price when booked: later price changes never alter what was paid. */
  readonly unitPricePaise: number;
  readonly totalPricePaise: number;
  readonly status: BookingStatus;
  readonly bookedAt: Date;
  readonly cancelledAt: Date | null;
}
