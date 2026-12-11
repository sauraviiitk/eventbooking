import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { buildTestApp } from '@test/support/app';
import { createUserWithToken } from '@test/support/auth';
import { anEvent } from '@test/support/builders/EventBuilder';
import { createTestPrisma, resetDatabase } from '@test/support/db';

const SEATS = 10;
const PARALLEL_REQUESTS = 25;

describe('booking under concurrency', () => {
  let prisma: PrismaClient;
  let app: Express;

  beforeAll(async () => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
    await resetDatabase(prisma);
  });

  afterAll(() => prisma.$disconnect());

  it(`never oversells: ${PARALLEL_REQUESTS} parallel one-ticket bookings for ${SEATS} seats`, async () => {
    const event = await new PrismaEventRepository(prisma).create(
      anEvent().withSeats(SEATS).build(),
    );
    const users = await Promise.all(
      Array.from({ length: PARALLEL_REQUESTS }, () => createUserWithToken(prisma)),
    );

    const responses = await Promise.all(
      users.map((user) =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', user.header)
          .send({ tickets: 1 }),
      ),
    );

    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(SEATS);
    expect(statuses.filter((status) => status === 409)).toHaveLength(PARALLEL_REQUESTS - SEATS);

    const row = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(row.seatsAvailable).toBe(0);
    expect(await prisma.booking.count({ where: { eventId: event.id } })).toBe(SEATS);
  });
});
