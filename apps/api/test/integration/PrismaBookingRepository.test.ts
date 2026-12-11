import type { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll } from 'vitest';
import { PrismaBookingRepository } from '@/infrastructure/prisma/PrismaBookingRepository';
import { PrismaEventRepository } from '@/infrastructure/prisma/PrismaEventRepository';
import { createUserWithToken } from '@test/support/auth';
import { describeBookingRepositoryContract } from '@test/support/contracts/bookingRepositoryContract';
import { createTestPrisma, resetDatabase } from '@test/support/db';

let prisma: PrismaClient;

beforeAll(() => {
  prisma = createTestPrisma();
});

afterAll(() => prisma.$disconnect());

describeBookingRepositoryContract('PrismaBookingRepository', async () => {
  await resetDatabase(prisma);
  const events = new PrismaEventRepository(prisma);
  return {
    bookings: new PrismaBookingRepository(prisma),
    createEvent: (event) => events.create(event),
    createUser: async () => (await createUserWithToken(prisma)).id,
  };
});
