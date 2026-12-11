/**
 * The single place where business error codes become HTTP status codes.
 * Unlisted domain codes fall back to 400.
 */
const STATUS_BY_CODE: Readonly<Record<string, number>> = {
  INVALID_EMAIL: 400,
  EMAIL_TAKEN: 409,
  INVALID_CREDENTIALS: 401,
};

export function statusForDomainCode(code: string): number {
  return STATUS_BY_CODE[code] ?? 400;
}
