import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../HttpError';

/** Brute-force protection for /auth/*: `max` attempts per IP per 15 minutes. */
export function authRateLimiter(max: number): RequestHandler {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new HttpError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, please try again later'));
    },
  });
}
