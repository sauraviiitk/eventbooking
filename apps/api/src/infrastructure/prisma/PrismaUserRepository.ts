import type { User as UserRow } from '@prisma/client';
import type { NewUser, UserRepository } from '@/application/ports/UserRepository';
import type { Email } from '@/domain/user/Email';
import { EmailAlreadyRegisteredError } from '@/domain/user/errors';
import type { User } from '@/domain/user/User';
import { type DbClient, isUniqueViolation } from './client';

function toDomain(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    createdAt: row.createdAt,
  };
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: DbClient) {}

  async findByEmail(email: Email): Promise<User | null> {
    const row = await this.db.user.findUnique({ where: { email: email.value } });
    return row ? toDomain(row) : null;
  }

  async create(input: NewUser): Promise<User> {
    try {
      const row = await this.db.user.create({
        data: {
          name: input.name,
          email: input.email.value,
          passwordHash: input.passwordHash,
          role: input.role,
        },
      });
      return toDomain(row);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new EmailAlreadyRegisteredError(input.email.value);
      }
      throw error;
    }
  }
}
