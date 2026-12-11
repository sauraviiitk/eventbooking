import type { RequestHandler } from 'express';
import type { TokenService } from '@/application/ports/TokenService';
import type { Role } from '@/domain/user/Role';
import { HttpError } from '../HttpError';

export function authenticate(tokens: TokenService): RequestHandler {
  return (req, _res, next) => {
    const [scheme, token] = req.headers.authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      next(HttpError.unauthenticated());
      return;
    }

    const payload = tokens.verify(token);
    if (!payload) {
      next(HttpError.unauthenticated('Invalid or expired token'));
      return;
    }

    req.auth = { userId: payload.sub, role: payload.role };
    next();
  };
}

/** Must run after authenticate. The server is the gate: hiding UI buttons is never the protection. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.auth) {
      next(HttpError.unauthenticated());
      return;
    }
    if (req.auth.role !== role) {
      next(HttpError.forbidden());
      return;
    }
    next();
  };
}
