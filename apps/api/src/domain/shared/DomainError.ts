/**
 * Base class for every business-rule violation. Each subclass carries a stable,
 * machine-readable code; the HTTP layer decides which status a code maps to.
 */
export abstract class DomainError extends Error {
  abstract readonly code: string;
  readonly details: Readonly<Record<string, unknown>>;

  protected constructor(message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.name = new.target.name;
    this.details = details;
  }
}
