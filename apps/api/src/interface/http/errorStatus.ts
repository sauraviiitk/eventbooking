/**
 * The single place where business error codes become HTTP status codes.
 * Unlisted domain codes (invalid values) fall back to 400.
 */
const STATUS_BY_CODE: Readonly<Record<string, number>> = {
  INVALID_CREDENTIALS: 401,
  NOT_BOOKING_OWNER: 403,
  BOOKING_NOT_FOUND: 404,
  EVENT_NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  BOOKING_ALREADY_CANCELLED: 409,
  DUPLICATE_EVENT_CODE: 409,
  EVENT_HAS_BOOKINGS: 409,
  SEATS_UNAVAILABLE: 409,
  EVENT_ALREADY_STARTED: 422,
};

export function statusForDomainCode(code: string): number {
  return STATUS_BY_CODE[code] ?? 400;
}
