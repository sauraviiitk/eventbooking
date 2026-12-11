import {
  addSeatsRequestSchema,
  createEventRequestSchema,
  idParamsSchema,
  paginationQuerySchema,
  searchEventsQuerySchema,
  updateEventRequestSchema,
} from '@event-booking/contracts';
import { Router } from 'express';
import type { TokenService } from '@/application/ports/TokenService';
import type { EventsController } from '../controllers/EventsController';
import { authenticate, requireRole } from '../middleware/authenticate';
import { validate } from '../middleware/validate';

export function eventsRoutes(controller: EventsController, tokens: TokenService): Router {
  const router = Router();
  const adminOnly = requireRole('ADMIN');

  router.use(authenticate(tokens));
  router.get('/', validate({ query: paginationQuerySchema }), controller.list);
  router.get('/search', validate({ query: searchEventsQuerySchema }), controller.search);
  router.post('/', adminOnly, validate({ body: createEventRequestSchema }), controller.create);
  router.put(
    '/:id',
    adminOnly,
    validate({ params: idParamsSchema, body: updateEventRequestSchema }),
    controller.update,
  );
  router.delete('/:id', adminOnly, validate({ params: idParamsSchema }), controller.remove);
  router.post(
    '/:id/add-seats',
    adminOnly,
    validate({ params: idParamsSchema, body: addSeatsRequestSchema }),
    controller.addSeats,
  );
  return router;
}
