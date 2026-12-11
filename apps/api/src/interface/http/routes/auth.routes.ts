import { loginRequestSchema, registerRequestSchema } from '@event-booking/contracts';
import { type RequestHandler, Router } from 'express';
import type { AuthController } from '../controllers/AuthController';
import { validate } from '../middleware/validate';

export function authRoutes(controller: AuthController, rateLimiter: RequestHandler): Router {
  const router = Router();
  router.use(rateLimiter);
  router.post('/register', validate({ body: registerRequestSchema }), controller.register);
  router.post('/login', validate({ body: loginRequestSchema }), controller.login);
  return router;
}
