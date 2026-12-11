import type { PrismaClient } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Email } from '@/domain/user/Email';
import { EmailAlreadyRegisteredError } from '@/domain/user/errors';
import { PrismaUserRepository } from '@/infrastructure/prisma/PrismaUserRepository';
import { createTestPrisma, resetDatabase } from '@test/support/db';

describe('PrismaUserRepository', () => {
  let prisma: PrismaClient;
  let users: PrismaUserRepository;

  beforeAll(() => {
    prisma = createTestPrisma();
    users = new PrismaUserRepository(prisma);
  });

  beforeEach(() => resetDatabase(prisma));

  afterAll(() => prisma.$disconnect());

  it('creates a user and finds it by email', async () => {
    const created = await users.create({
      name: 'Asha',
      email: Email.of('asha@example.com'),
      passwordHash: 'hash',
      role: 'USER',
    });

    const found = await users.findByEmail(Email.of('ASHA@example.com'));

    expect(found).toEqual(created);
    expect(found).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'USER' });
    expect(found?.createdAt).toBeInstanceOf(Date);
  });

  it('returns null for an unknown email', async () => {
    expect(await users.findByEmail(Email.of('nobody@example.com'))).toBeNull();
  });

  it('maps the unique-index violation to EmailAlreadyRegisteredError', async () => {
    const input = {
      name: 'Asha',
      email: Email.of('asha@example.com'),
      passwordHash: 'hash',
      role: 'USER' as const,
    };
    await users.create(input);

    await expect(users.create(input)).rejects.toThrow(EmailAlreadyRegisteredError);
  });
});
