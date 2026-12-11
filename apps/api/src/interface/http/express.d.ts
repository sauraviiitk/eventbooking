import type { Role } from '@/domain/user/Role';

declare global {
  namespace Express {
    interface Request {
      /** Set by the authenticate middleware once the bearer token is verified. */
      auth?: { userId: string; role: Role };
      /** Set by the validate middleware: parsed (and stripped) request parts. */
      validated?: { body?: unknown; query?: unknown; params?: unknown };
    }
  }
}

export {};
