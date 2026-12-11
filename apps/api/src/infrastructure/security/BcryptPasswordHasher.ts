import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '@/application/ports/PasswordHasher';

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number = 12) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
