import { beforeEach, describe, expect, it } from 'vitest';
import { LoginUser } from '@/application/auth/LoginUser';
import { RegisterUser } from '@/application/auth/RegisterUser';
import { FakePasswordHasher } from '@test/support/fakes/FakePasswordHasher';
import { FakeTokenService } from '@test/support/fakes/FakeTokenService';
import { InMemoryUserRepository } from '@test/support/fakes/InMemoryUserRepository';

describe('LoginUser', () => {
  let loginUser: LoginUser;

  beforeEach(async () => {
    const users = new InMemoryUserRepository();
    const hasher = new FakePasswordHasher();
    const tokens = new FakeTokenService();
    await new RegisterUser(users, hasher, tokens).execute({
      name: 'Asha',
      email: 'asha@example.com',
      password: 'secret123',
    });
    loginUser = new LoginUser(users, hasher, tokens);
  });

  it('returns the user and a token for valid credentials', async () => {
    const { user, token } = await loginUser.execute({
      email: 'Asha@Example.com',
      password: 'secret123',
    });

    expect(user.email).toBe('asha@example.com');
    expect(token).toBe(`token:${user.id}:USER`);
  });
});
