import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { Event } from '@/domain/event/Event';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { buildTestApp } from '@test/support/app';
import { createUserWithToken, type TestUser } from '@test/support/auth';
import { anEvent } from '@test/support/builders/EventBuilder';
import { createTestPrisma, resetDatabase } from '@test/support/db';

describe('POST /api/events/:id/add-seats', () => {
  let prisma: PrismaClient;
  let app: Express;
  let admin: TestUser;
  let user: TestUser;
  let event: Event;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createUserWithToken(prisma, 'ADMIN');
    user = await createUserWithToken(prisma);
    event = await new PrismaEventRepository(prisma).create(anEvent().withSeats(0).build());
  });

  afterAll(() => prisma.$disconnect());

  const addSeats = (seats: unknown, as = admin, eventId = event.id) =>
    request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', as.header)
      .send({ seats });

  it('returns 200 with the event and the new seat count', async () => {
    const response = await addSeats(40);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ id: event.id, seatsAvailable: 40 });
  });

  it('makes a sold-out event bookable again', async () => {
    await addSeats(1);

    const booking = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.header)
      .send({ tickets: 1 });

    expect(booking.status).toBe(201);
  });

  it.each([0, -1, 2.5, 'ten'])('returns 400 when seats is %j', async (seats) => {
    expect((await addSeats(seats)).status).toBe(400);
  });

  it('returns 403 for a USER', async () => {
    expect((await addSeats(5, user)).status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await addSeats(5, admin, randomUUID());

    expect(response.status).toBe(404);
  });
});
