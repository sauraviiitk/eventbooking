import type { PrismaClient, Role } from '@prisma/client';
import { JwtTokenService } from '@/infrastructure/security/JwtTokenService';
import { TEST_JWT_SECRET } from './app';

const tokens = new JwtTokenService(TEST_JWT_SECRET, '1h');
let sequence = 0;

export interface TestUser {
  id: string;
  token: string;
  header: string;
}

/** Inserts a user directly and returns a valid bearer header for them. */
export async function createUserWithToken(
  prisma: PrismaClient,
  role: Role = 'USER',
): Promise<TestUser> {
  sequence += 1;
  const user = await prisma.user.create({
    data: {
      name: `${role} ${sequence}`,
      email: `${role.toLowerCase()}${sequence}@example.com`,
      passwordHash: 'not-used',
      role,
    },
  });
  const token = tokens.issue({ sub: user.id, role });
  return { id: user.id, token, header: `Bearer ${token}` };
}
