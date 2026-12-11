import type { PrismaClient } from '@prisma/client';
import type { SignOptions } from 'jsonwebtoken';
import type { Logger } from 'pino';
import type { AppDependencies } from '@/app';
import { LoginUser } from '@/application/auth/LoginUser';
import { RegisterUser } from '@/application/auth/RegisterUser';
import { BookTickets } from '@/application/bookings/BookTickets';
import { CancelBooking } from '@/application/bookings/CancelBooking';
import { ListMyBookings } from '@/application/bookings/ListMyBookings';
import { AddSeats } from '@/application/events/AddSeats';
import { CreateEvent } from '@/application/events/CreateEvent';
import { DeleteEvent } from '@/application/events/DeleteEvent';
import { ListUpcomingEvents } from '@/application/events/ListUpcomingEvents';
import { SearchEvents } from '@/application/events/SearchEvents';
import { UpdateEvent } from '@/application/events/UpdateEvent';
import type { Clock } from '@/application/ports/Clock';
import type { Env } from '@/config/env';
import { SystemClock } from '@/infrastructure/clock/SystemClock';
import { PrismaBookingRepository } from '@/infrastructure/prisma/PrismaBookingRepository';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { PrismaEventSeatReserver } from '@/infrastructure/prisma/PrismaEventSeatReserver';
import { PrismaUnitOfWork } from '@/infrastructure/prisma/PrismaUnitOfWork';
import { PrismaUserRepository } from '@/infrastructure/prisma/PrismaUserRepository';
import { BcryptPasswordHasher } from '@/infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '@/infrastructure/security/JwtTokenService';
import { AuthController } from '@/interface/http/controllers/AuthController';
import { BookingsController } from '@/interface/http/controllers/BookingsController';
import { EventsController } from '@/interface/http/controllers/EventsController';
import { authRateLimiter } from '@/interface/http/middleware/rateLimit';
import { authRoutes } from '@/interface/http/routes/auth.routes';
import { bookingsRoutes } from '@/interface/http/routes/bookings.routes';
import { eventsRoutes } from '@/interface/http/routes/events.routes';

export interface ContainerOptions {
  env: Env;
  prisma: PrismaClient;
  logger: Logger;
  /** Overridable so tests can pin "now". */
  clock?: Clock;
}

/**
 * Composition root: the only place that knows every concrete class. Each adapter is built once
 * and injected into the use cases that depend on its port.
 */
export function buildContainer({
  env,
  prisma,
  logger,
  clock = new SystemClock(),
}: ContainerOptions): AppDependencies {
  const users = new PrismaUserRepository(prisma);
  const events = new PrismaEventRepository(prisma);
  const hasher = new BcryptPasswordHasher(env.BCRYPT_COST);
  const tokens = new JwtTokenService(
    env.JWT_SECRET,
    env.JWT_EXPIRES_IN as NonNullable<SignOptions['expiresIn']>,
  );

  const authController = new AuthController(
    new RegisterUser(users, hasher, tokens),
    new LoginUser(users, hasher, tokens),
  );
  const eventsController = new EventsController({
    listUpcoming: new ListUpcomingEvents(events, clock),
    search: new SearchEvents(events, clock),
    create: new CreateEvent(events, clock),
    update: new UpdateEvent(events, clock),
    delete: new DeleteEvent(events),
    addSeats: new AddSeats(new PrismaEventSeatReserver(prisma)),
  });

  const unitOfWork = new PrismaUnitOfWork(prisma);
  const bookingsController = new BookingsController({
    book: new BookTickets(unitOfWork, clock),
    listMine: new ListMyBookings(new PrismaBookingRepository(prisma)),
    cancel: new CancelBooking(unitOfWork, clock),
  });

  return {
    logger,
    corsOrigins: env.CORS_ORIGIN,
    checkDatabase: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
    routers: [
      ['/auth', authRoutes(authController, authRateLimiter(env.AUTH_RATE_LIMIT_MAX))],
      ['/events', eventsRoutes(eventsController, tokens)],
      ['', bookingsRoutes(bookingsController, tokens)],
    ],
  };
}
