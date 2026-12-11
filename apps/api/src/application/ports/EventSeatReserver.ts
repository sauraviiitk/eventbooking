export interface SeatReservation {
  /** The event price at the moment the seats were taken. */
  pricePaise: number;
  seatsAvailable: number;
}

/**
 * The single owner of the seat invariant. Implementations must make each operation atomic:
 * two concurrent reservations can never both take the last seat.
 */
export interface EventSeatReserver {
  /** Takes the seats only if enough are left and the event has not started; otherwise null. */
  reserveSeats(eventId: string, tickets: number, now: Date): Promise<SeatReservation | null>;
  releaseSeats(eventId: string, tickets: number): Promise<void>;
}
