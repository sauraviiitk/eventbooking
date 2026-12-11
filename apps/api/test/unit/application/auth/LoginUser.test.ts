import { beforeEach, describe, expect, it } from 'vitest';
import { LoginUser } from '@/application/auth/LoginUser';
import { RegisterUser } from '@/application/auth/RegisterUser';
import { InvalidCredentialsError } from '@/domain/user/errors';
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

  it('rejects a wrong password', async () => {
    await expect(
      loginUser.execute({ email: 'asha@example.com', password: 'wrong-pass1' }),
    ).rejects.toThrow(InvalidCredentialsError);
  });

  it('rejects an unknown email with the same error as a wrong password', async () => {
    const unknownEmail = loginUser.execute({ email: 'nobody@example.com', password: 'secret123' });
    const wrongPassword = loginUser.execute({ email: 'asha@example.com', password: 'nope12345' });

    await expect(unknownEmail).rejects.toThrow(InvalidCredentialsError);
    await expect(wrongPassword).rejects.toThrow(InvalidCredentialsError);
    await expect(unknownEmail).rejects.toThrow('Invalid email or password');
    await expect(wrongPassword).rejects.toThrow('Invalid email or password');
  });

  it('treats a malformed email as invalid credentials', async () => {
    await expect(loginUser.execute({ email: 'not-an-email', password: 'x' })).rejects.toThrow(
      InvalidCredentialsError,
    );
  });
});
