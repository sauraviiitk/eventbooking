import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { buildTestApp } from '@test/support/app';
import { createUserWithToken, type TestUser } from '@test/support/auth';
import { anEvent } from '@test/support/builders/EventBuilder';
import { createTestPrisma, resetDatabase } from '@test/support/db';
import { FIXED_NOW } from '@test/support/FixedClock';
import { shift } from '@test/support/time';

describe('GET /api/events/search', () => {
  let prisma: PrismaClient;
  let app: Express;
  let user: TestUser;

  beforeAll(() => {
    prisma = createTestPrisma();
    app = buildTestApp(prisma);
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
    user = await createUserWithToken(prisma);
    const events = new PrismaEventRepository(prisma);
    await events.create(
      anEvent()
        .withCode('JAZZ-MUM')
        .named('Mumbai Jazz Night')
        .at('Blue Frog, Mumbai')
        .startingIn('2d')
        .pricedAtPaise(80_000)
        .build(),
    );
    await events.create(
      anEvent()
        .withCode('TECH-BLR')
        .named('Tech Summit')
        .at('BIEC, Bengaluru')
        .inCategory('CONFERENCE')
        .startingIn('10d')
        .pricedAtPaise(250_000)
        .build(),
    );
    await events.create(anEvent().withCode('OLD-JAZZ').named('Old Jazz').startingIn('-1d').build());
  });

  afterAll(() => prisma.$disconnect());

  const search = (query: string) =>
    request(app).get(`/api/events/search?${query}`).set('Authorization', user.header);

  it('returns 401 without a token', async () => {
    expect((await request(app).get('/api/events/search')).status).toBe(401);
  });

  it('filters by name and never returns past events', async () => {
    const response = await search('q=jazz');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ page: 1, limit: 20, total: 1 });
    expect(response.body.data[0].code).toBe('JAZZ-MUM');
  });

  it('combines category, price range in rupees and date range', async () => {
    const from = encodeURIComponent(shift(FIXED_NOW, '5d').toISOString());
    const response = await search(`category=CONFERENCE&minPrice=1000&maxPrice=2500&from=${from}`);

    expect(response.body.data.map((e: { code: string }) => e.code)).toEqual(['TECH-BLR']);
  });

  it('returns 400 when minPrice is greater than maxPrice', async () => {
    const response = await search('minPrice=500&maxPrice=100');

    expect(response.status).toBe(400);
    expect(response.body.error.details.issues[0].path).toBe('maxPrice');
  });

  it('returns 400 for an unknown category', async () => {
    expect((await search('category=OPERA')).status).toBe(400);
  });
});
