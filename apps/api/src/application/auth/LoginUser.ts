import type { PasswordHasher } from '@/application/ports/PasswordHasher';
import type { TokenService } from '@/application/ports/TokenService';
import type { UserRepository } from '@/application/ports/UserRepository';
import { Email } from '@/domain/user/Email';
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
    const user = await this.users.findByEmail(Email.of(input.email));
    if (!user) {
      throw new Error('User not found');
    }

    return { user, token: this.tokens.issue({ sub: user.id, role: user.role }) };
  }
}
