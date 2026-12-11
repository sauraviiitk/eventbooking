import type { PrismaClient } from '@prisma/client';
import type { TransactionalPorts, UnitOfWork } from '@/application/ports/UnitOfWork';
import { PrismaBookingRepository } from './PrismaBookingRepository';
import { PrismaEventRepository } from './PrismaEventRepository';
import { PrismaEventSeatReserver } from './PrismaEventSeatReserver';

/** One database transaction per unit of work; every port inside shares the same connection. */
export class PrismaUnitOfWork implements UnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  run<T>(work: (ports: TransactionalPorts) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) =>
      work({
        seats: new PrismaEventSeatReserver(tx),
        bookings: new PrismaBookingRepository(tx),
        events: new PrismaEventRepository(tx),
      }),
    );
  }
}
