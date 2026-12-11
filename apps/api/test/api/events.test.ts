import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { buildTestApp } from '@test/support/app';
import { createUserWithToken, type TestUser } from '@test/support/auth';
import { createTestPrisma, resetDatabase } from '@test/support/db';
import { FIXED_NOW } from '@test/support/FixedClock';
import { shift } from '@test/support/time';

const newEvent = (overrides: Record<string, unknown> = {}) => ({
  code: 'coldplay-mum',
  name: 'Coldplay Live',
  venue: 'DY Patil Stadium',
  category: 'CONCERT',
  startsAt: shift(FIXED_NOW, '30d').toISOString(),
  price: '4999.50',
  seats: 500,
  ...overrides,
});

describe('events API', () => {
  let prisma: PrismaClient;
  let app: Express;
  let admin: TestUser;
  let user: TestUser;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    admin = await createUserWithToken(prisma, 'ADMIN');
    user = await createUserWithToken(prisma, 'USER');
  });

  afterAll(() => prisma.$disconnect());

  const createAsAdmin = (body = newEvent()) =>
    request(app).post('/api/events').set('Authorization', admin.header).send(body);

  describe('POST /api/events', () => {
    it('returns 201 with the event, price as a rupee string', async () => {
      const response = await createAsAdmin();

      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        id: expect.any(String),
        code: 'COLDPLAY-MUM',
        name: 'Coldplay Live',
        venue: 'DY Patil Stadium',
        category: 'CONCERT',
        startsAt: shift(FIXED_NOW, '30d').toISOString(),
        price: '4999.50',
        pricePaise: 499950,
        seatsAvailable: 500,
      });
    });

    it('returns 401 without a token and 403 for a USER', async () => {
      const anonymous = await request(app).post('/api/events').send(newEvent());
      const asUser = await request(app)
        .post('/api/events')
        .set('Authorization', user.header)
        .send(newEvent());

      expect(anonymous.status).toBe(401);
      expect(asUser.status).toBe(403);
    });

    it('returns 400 for an invalid body', async () => {
      const response = await createAsAdmin(newEvent({ seats: -5 }));

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_FAILED');
    });

    it('returns 400 EVENT_IN_PAST for a start time in the past', async () => {
      const response = await createAsAdmin(
        newEvent({ startsAt: shift(FIXED_NOW, '-1d').toISOString() }),
      );

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('EVENT_IN_PAST');
    });

    it('returns 409 DUPLICATE_EVENT_CODE for an existing code in any case', async () => {
      await createAsAdmin();

      const response = await createAsAdmin(newEvent({ code: 'COLDPLAY-mum' }));

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('DUPLICATE_EVENT_CODE');
    });
  });

  describe('GET /api/events', () => {
    it('returns 401 without a token', async () => {
      expect((await request(app).get('/api/events')).status).toBe(401);
    });

    it('lists upcoming events for a signed-in user, soonest first, paginated', async () => {
      await createAsAdmin(
        newEvent({ code: 'LATER', startsAt: shift(FIXED_NOW, '9d').toISOString() }),
      );
      await createAsAdmin(
        newEvent({ code: 'SOON', startsAt: shift(FIXED_NOW, '1d').toISOString() }),
      );

      const response = await request(app)
        .get('/api/events?limit=1')
        .set('Authorization', user.header);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ page: 1, limit: 1, total: 2 });
      expect(response.body.data.map((e: { code: string }) => e.code)).toEqual(['SOON']);
    });

    it('returns 400 for a limit above 50', async () => {
      const response = await request(app)
        .get('/api/events?limit=500')
        .set('Authorization', user.header);

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates details but ignores seats', async () => {
      const { body: created } = await createAsAdmin();

      const response = await request(app)
        .put(`/api/events/${created.id}`)
        .set('Authorization', admin.header)
        .send({ venue: 'Wankhede', price: 999, seats: 1 });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        venue: 'Wankhede',
        price: '999.00',
        seatsAvailable: 500,
      });
    });

    it("returns 409 when taking another event's code", async () => {
      await createAsAdmin(newEvent({ code: 'TAKEN' }));
      const { body: other } = await createAsAdmin(newEvent({ code: 'OTHER' }));

      const response = await request(app)
        .put(`/api/events/${other.id}`)
        .set('Authorization', admin.header)
        .send({ code: 'taken' });

      expect(response.status).toBe(409);
    });

    it('returns 404 for an unknown id, 400 for a malformed id and 403 for a USER', async () => {
      const unknown = await request(app)
        .put(`/api/events/${randomUUID()}`)
        .set('Authorization', admin.header)
        .send({ name: 'x y' });
      const malformed = await request(app)
        .put('/api/events/not-a-uuid')
        .set('Authorization', admin.header)
        .send({ name: 'x y' });
      const asUser = await request(app)
        .put(`/api/events/${randomUUID()}`)
        .set('Authorization', user.header)
        .send({ name: 'x y' });

      expect(unknown.status).toBe(404);
      expect(unknown.body.error.code).toBe('EVENT_NOT_FOUND');
      expect(malformed.status).toBe(400);
      expect(asUser.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('returns 204 and removes the event', async () => {
      const { body: created } = await createAsAdmin();

      const response = await request(app)
        .delete(`/api/events/${created.id}`)
        .set('Authorization', admin.header);

      expect(response.status).toBe(204);
      expect(await prisma.event.count()).toBe(0);
    });

    it('returns 404 for an unknown id and 403 for a USER', async () => {
      const unknown = await request(app)
        .delete(`/api/events/${randomUUID()}`)
        .set('Authorization', admin.header);
      const asUser = await request(app)
        .delete(`/api/events/${randomUUID()}`)
        .set('Authorization', user.header);

      expect(unknown.status).toBe(404);
      expect(asUser.status).toBe(403);
    });
  });
});
