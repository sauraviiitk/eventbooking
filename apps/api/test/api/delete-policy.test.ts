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
import { FIXED_NOW } from '@test/support/FixedClock';

describe('DELETE /api/events/:id with bookings', () => {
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
    event = await new PrismaEventRepository(prisma).create(anEvent().withSeats(10).build());
  });

  afterAll(() => prisma.$disconnect());

  const deleteEvent = () =>
    request(app).delete(`/api/events/${event.id}`).set('Authorization', admin.header);

  it('returns 409 EVENT_HAS_BOOKINGS and keeps the event when bookings are confirmed', async () => {
    await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', user.header)
      .send({ tickets: 2 });

    const response = await deleteEvent();

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_BOOKINGS');
    expect(await prisma.event.count()).toBe(1);
  });

  it('deletes an event whose bookings are all cancelled', async () => {
    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        tickets: 1,
        unitPricePaise: event.pricePaise,
        totalPricePaise: event.pricePaise,
        status: 'CANCELLED',
        bookedAt: FIXED_NOW,
        cancelledAt: FIXED_NOW,
      },
    });

    const response = await deleteEvent();

    expect(response.status).toBe(204);
    expect(await prisma.event.count()).toBe(0);
  });
});
