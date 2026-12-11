import {
  bookTicketsRequestSchema,
  idParamsSchema,
  paginationQuerySchema,
} from '@event-booking/contracts';
import { Router } from 'express';
import type { TokenService } from '@/application/ports/TokenService';
import type { BookingsController } from '../controllers/BookingsController';
import { authenticate } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

/** Mounted at /api: booking routes live under both /events/:id and /bookings. */
export function bookingsRoutes(controller: BookingsController, tokens: TokenService): Router {
  const router = Router();
  const signedIn = authenticate(tokens);

  router.post(
    '/events/:id/book',
    signedIn,
    validate({ params: idParamsSchema, body: bookTicketsRequestSchema }),
    controller.book,
  );
  router.get(
    '/bookings/me',
    signedIn,
    validate({ query: paginationQuerySchema }),
    controller.listMine,
  );
  router.post(
    '/bookings/:id/cancel',
    signedIn,
    validate({ params: idParamsSchema }),
    controller.cancel,
  );
  return router;
}
