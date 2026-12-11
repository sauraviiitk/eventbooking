import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BookTickets } from '@/application/bookings/BookTickets';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { PrismaEventSeatReserver } from '@/infrastructure/prisma/PrismaEventSeatReserver';
import { PrismaUnitOfWork } from '@/infrastructure/prisma/PrismaUnitOfWork';
import { createUserWithToken } from '@test/support/auth';
import { anEvent } from '@test/support/builders/EventBuilder';
import { describeSeatReserverContract } from '@test/support/contracts/seatReserverContract';
import { createTestPrisma, resetDatabase } from '@test/support/db';
import { FixedClock } from '@test/support/FixedClock';

let prisma: PrismaClient;

beforeAll(() => {
  prisma = createTestPrisma();
});

afterAll(() => prisma.$disconnect());

describeSeatReserverContract('PrismaEventSeatReserver', async () => {
  await resetDatabase(prisma);
  const events = new PrismaEventRepository(prisma);
  const seats = new PrismaEventSeatReserver(prisma);
  return {
    create: (event) => events.create(event),
    findById: (id) => events.findById(id),
    reserveSeats: (eventId, tickets, now) => seats.reserveSeats(eventId, tickets, now),
    releaseSeats: (eventId, tickets) => seats.releaseSeats(eventId, tickets),
  };
});

describe('BookTickets on PrismaUnitOfWork', () => {
  let bookTickets: BookTickets;
  let events: PrismaEventRepository;

  beforeEach(async () => {
    await resetDatabase(prisma);
    events = new PrismaEventRepository(prisma);
    bookTickets = new BookTickets(new PrismaUnitOfWork(prisma), new FixedClock());
  });

  it('stores the booking row and takes the seats in one transaction', async () => {
    const user = await createUserWithToken(prisma);
    const event = await events.create(anEvent().withSeats(10).pricedAtPaise(20_000).build());

    const booking = await bookTickets.execute({ userId: user.id, eventId: event.id, tickets: 4 });

    const row = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(row).toMatchObject({ tickets: 4, unitPricePaise: 20_000, totalPricePaise: 80_000 });
    expect((await events.findById(event.id))?.seatsAvailable).toBe(6);
  });

  it('rolls the seat decrement back when the booking insert fails', async () => {
    const event = await events.create(anEvent().withSeats(10).build());

    // No such user: the foreign key rejects the insert after the seats were taken.
    await expect(
      bookTickets.execute({ userId: randomUUID(), eventId: event.id, tickets: 4 }),
    ).rejects.toThrow();

    expect((await events.findById(event.id))?.seatsAvailable).toBe(10);
    expect(await prisma.booking.count()).toBe(0);
  });
});
