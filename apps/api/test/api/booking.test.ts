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
import { FIXED_NOW, FixedClock } from '@test/support/FixedClock';

describe('POST /api/events/:id/book', () => {
  let prisma: PrismaClient;
  let app: Express;
  let user: TestUser;
  let admin: TestUser;
  let event: Event;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    user = await createUserWithToken(prisma);
    admin = await createUserWithToken(prisma, 'ADMIN');
    event = await new PrismaEventRepository(prisma).create(
      anEvent().withSeats(5).pricedAtPaise(150_050).startingIn('2d').build(),
    );
  });

  afterAll(() => prisma.$disconnect());

  const book = (tickets: unknown, eventId = event.id, as = user, target = app) =>
    request(target)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', as.header)
      .send({ tickets });
  const seatsLeft = async () =>
    (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable;

  it('returns 201 with the booking and prices as rupee strings', async () => {
    const response = await book(3);

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      id: expect.any(String),
      eventId: event.id,
      tickets: 3,
      unitPrice: '1500.50',
      unitPricePaise: 150_050,
      totalPrice: '4501.50',
      totalPricePaise: 450_150,
      status: 'CONFIRMED',
      bookedAt: FIXED_NOW.toISOString(),
      cancelledAt: null,
    });
    expect(await seatsLeft()).toBe(2);
  });

  it('returns 401 without a token', async () => {
    const response = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
  });

  it.each([0, -1, 1.5, 'two'])('returns 400 for %j tickets', async (tickets) => {
    const response = await book(tickets);

    expect(response.status).toBe(400);
    expect(await seatsLeft()).toBe(5);
  });

  it('returns 404 for an unknown event', async () => {
    const response = await book(1, randomUUID());

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });

  it('returns 409 SEATS_UNAVAILABLE and leaves seats unchanged when not enough are left', async () => {
    const response = await book(6);

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'SEATS_UNAVAILABLE',
      message: 'Only 5 seats left',
      details: { requested: 6, available: 5 },
    });
    expect(await seatsLeft()).toBe(5);
  });

  it('returns 422 EVENT_ALREADY_STARTED once the event has started', async () => {
    const later = buildTestApp(prisma, {
      clock: new FixedClock(new Date(event.startsAt.getTime() + 60_000)),
    });

    const response = await book(1, event.id, user, later);

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('keeps the original total after the admin changes the price', async () => {
    const { body: booking } = await book(2);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', admin.header)
      .send({ price: '9999' });

    const row = await prisma.booking.findUniqueOrThrow({ where: { id: booking.id } });
    expect(row).toMatchObject({ unitPricePaise: 150_050, totalPricePaise: 300_100 });
  });
});
