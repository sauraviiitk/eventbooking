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
import { shift } from '@test/support/time';

describe('my bookings API', () => {
  let prisma: PrismaClient;
  let app: Express;
  let user: TestUser;
  let other: TestUser;
  let event: Event;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    user = await createUserWithToken(prisma);
    other = await createUserWithToken(prisma);
    event = await new PrismaEventRepository(prisma).create(
      anEvent()
        .withCode('COMEDY-01')
        .named('Stand-up Night')
        .withSeats(10)
        .pricedAtPaise(49_900)
        .startingIn('3d')
        .build(),
    );
  });

  afterAll(() => prisma.$disconnect());

  const book = (tickets: number, as = user, target = app) =>
    request(target)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', as.header)
      .send({ tickets });
  const cancel = (bookingId: string, as = user, target = app) =>
    request(target).post(`/api/bookings/${bookingId}/cancel`).set('Authorization', as.header);
  const seatsLeft = async () =>
    (await prisma.event.findUniqueOrThrow({ where: { id: event.id } })).seatsAvailable;

  describe('GET /api/bookings/me', () => {
    it('returns only my bookings, newest first, with event summaries', async () => {
      const first = await book(
        1,
        user,
        buildTestApp(prisma, { clock: new FixedClock(shift(FIXED_NOW, '-1h')) }),
      );
      const second = await book(2);
      await book(3, other);

      const response = await request(app).get('/api/bookings/me').set('Authorization', user.header);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ page: 1, limit: 20, total: 2 });
      expect(response.body.data.map((b: { id: string }) => b.id)).toEqual([
        second.body.id,
        first.body.id,
      ]);
      expect(response.body.data[0]).toEqual({
        ...second.body,
        event: {
          id: event.id,
          code: 'COMEDY-01',
          name: 'Stand-up Night',
          venue: event.venue,
          category: event.category,
          startsAt: event.startsAt.toISOString(),
        },
      });
    });

    it('paginates with page and limit', async () => {
      await book(1);
      await book(1);

      const response = await request(app)
        .get('/api/bookings/me?page=2&limit=1')
        .set('Authorization', user.header);

      expect(response.body).toMatchObject({ page: 2, limit: 1, total: 2 });
      expect(response.body.data).toHaveLength(1);
    });

    it('returns 400 for an invalid limit', async () => {
      const response = await request(app)
        .get('/api/bookings/me?limit=500')
        .set('Authorization', user.header);

      expect(response.status).toBe(400);
    });

    it('returns 401 without a token', async () => {
      expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels my booking and returns the seats', async () => {
      const { body: booking } = await book(4);
      expect(await seatsLeft()).toBe(6);

      const response = await cancel(booking.id);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ...booking,
        status: 'CANCELLED',
        cancelledAt: FIXED_NOW.toISOString(),
      });
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 403 NOT_BOOKING_OWNER for a booking of another user', async () => {
      const { body: booking } = await book(4);

      const response = await cancel(booking.id, other);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('NOT_BOOKING_OWNER');
      expect(await seatsLeft()).toBe(6);
    });

    it('returns 404 BOOKING_NOT_FOUND for an unknown booking', async () => {
      const response = await cancel(randomUUID());

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('BOOKING_NOT_FOUND');
    });

    it('returns 400 for a malformed id', async () => {
      expect((await cancel('not-a-uuid')).status).toBe(400);
    });

    it('returns 409 BOOKING_ALREADY_CANCELLED on a second cancel', async () => {
      const { body: booking } = await book(4);
      await cancel(booking.id);

      const response = await cancel(booking.id);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 422 EVENT_ALREADY_STARTED after the start', async () => {
      const { body: booking } = await book(4);
      const later = buildTestApp(prisma, { clock: new FixedClock(event.startsAt) });

      const response = await cancel(booking.id, user, later);

      expect(response.status).toBe(422);
      expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('returns the seats only once when the same booking is cancelled in parallel', async () => {
      const { body: booking } = await book(4);

      const responses = await Promise.all(Array.from({ length: 5 }, () => cancel(booking.id)));

      expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 401 without a token', async () => {
      expect((await request(app).post(`/api/bookings/${randomUUID()}/cancel`)).status).toBe(401);
    });
  });
});
