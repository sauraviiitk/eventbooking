import { beforeEach, describe, expect, it } from 'vitest';
import { RegisterUser } from '@/application/auth/RegisterUser';
import { EmailAlreadyRegisteredError } from '@/domain/user/errors';
import { FakePasswordHasher } from '@test/support/fakes/FakePasswordHasher';
import { FakeTokenService } from '@test/support/fakes/FakeTokenService';
import { InMemoryUserRepository } from '@test/support/fakes/InMemoryUserRepository';

describe('RegisterUser', () => {
  let users: InMemoryUserRepository;
  let registerUser: RegisterUser;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    registerUser = new RegisterUser(users, new FakePasswordHasher(), new FakeTokenService());
  });

  it('creates a USER with a hashed password and a normalised email', async () => {
    const { user } = await registerUser.execute({
      name: ' Asha ',
      email: 'Asha@Example.com',
      password: 'secret123',
    });

    expect(user).toMatchObject({
      name: 'Asha',
      email: 'asha@example.com',
      passwordHash: 'hashed:secret123',
      role: 'USER',
    });
    expect(users.all()).toHaveLength(1);
  });

  it('returns an access token for the new user', async () => {
    const { user, token } = await registerUser.execute({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'secret123',
    });

    expect(token).toBe(`token:${user.id}:USER`);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await registerUser.execute({ name: 'Asha', email: 'asha@example.com', password: 'secret123' });

    await expect(
      registerUser.execute({ name: 'Other', email: 'ASHA@example.com', password: 'secret456' }),
    ).rejects.toThrow(EmailAlreadyRegisteredError);
    expect(users.all()).toHaveLength(1);
  });
});
