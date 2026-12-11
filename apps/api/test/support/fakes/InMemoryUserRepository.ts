import { randomUUID } from 'node:crypto';
import type { NewUser, UserRepository } from '@/application/ports/UserRepository';
import type { Email } from '@/domain/user/Email';
import type { User } from '@/domain/user/User';

export class InMemoryUserRepository implements UserRepository {
  private readonly users = new Map<string, User>();

  async findByEmail(email: Email): Promise<User | null> {
    return [...this.users.values()].find((user) => user.email === email.value) ?? null;
  }

  async create(input: NewUser): Promise<User> {
    const user: User = {
      id: randomUUID(),
      name: input.name,
      email: input.email.value,
      passwordHash: input.passwordHash,
      role: input.role,
      createdAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  all(): User[] {
    return [...this.users.values()];
  }
}
