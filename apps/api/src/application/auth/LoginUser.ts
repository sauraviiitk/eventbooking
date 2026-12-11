import type { PasswordHasher } from '@/application/ports/PasswordHasher';
import type { TokenService } from '@/application/ports/TokenService';
import type { UserRepository } from '@/application/ports/UserRepository';
import { Email } from '@/domain/user/Email';
import { InvalidCredentialsError, InvalidEmailError } from '@/domain/user/errors';
import type { User } from '@/domain/user/User';
import type { AuthResult } from './AuthResult';

export interface LoginUserInput {
  email: string;
  password: string;
}

export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: LoginUserInput): Promise<AuthResult> {
    const user = await this.findUser(input.email);
    const passwordMatches = user
      ? await this.hasher.verify(input.password, user.passwordHash)
      : false;
    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    return { user, token: this.tokens.issue({ sub: user.id, role: user.role }) };
  }

  private async findUser(rawEmail: string): Promise<User | null> {
    let email: Email;
    try {
      email = Email.of(rawEmail);
    } catch (error) {
      if (error instanceof InvalidEmailError) return null;
      throw error;
    }
    return this.users.findByEmail(email);
  }
}
