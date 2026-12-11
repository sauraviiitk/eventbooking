import type { PasswordHasher } from '@/application/ports/PasswordHasher';

/** Reversible and instant, so use-case tests stay in the millisecond range. */
export class FakePasswordHasher implements PasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }

  async verify(plain: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plain}`;
  }
}
