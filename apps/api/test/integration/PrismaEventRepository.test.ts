import type { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { anEvent } from '@test/support/builders/EventBuilder';
import { describeEventRepositoryContract } from '@test/support/contracts/eventRepositoryContract';
import { createTestPrisma, resetDatabase } from '@test/support/db';

let prisma: PrismaClient;

beforeAll(() => {
  prisma = createTestPrisma();
});

afterAll(() => prisma.$disconnect());

describeEventRepositoryContract('PrismaEventRepository', async () => {
  await resetDatabase(prisma);
  return new PrismaEventRepository(prisma);
});

describe('events table constraints', () => {
  it('refuses negative seats even if application code tried to store them', async () => {
    await resetDatabase(prisma);
    const event = await new PrismaEventRepository(prisma).create(anEvent().withSeats(1).build());

    await expect(
      prisma.event.update({ where: { id: event.id }, data: { seatsAvailable: -1 } }),
    ).rejects.toThrow(/events_seats_available_non_negative/);
  });
});
