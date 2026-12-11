import type { PasswordHasher } from '@/application/ports/PasswordHasher';
import type { TokenService } from '@/application/ports/TokenService';
import type { UserRepository } from '@/application/ports/UserRepository';
import { Email } from '@/domain/user/Email';
import { EmailAlreadyRegisteredError } from '@/domain/user/errors';
import { Role } from '@/domain/user/Role';
import type { AuthResult } from './AuthResult';

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

/** Self-registration always creates a USER; admins are only ever seeded. */
export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: RegisterUserInput): Promise<AuthResult> {
    const email = Email.of(input.email);
    if (await this.users.findByEmail(email)) {
      throw new EmailAlreadyRegisteredError(email.value);
    }

    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.users.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: Role.USER,
    });

    return { user, token: this.tokens.issue({ sub: user.id, role: user.role }) };
  }
}
