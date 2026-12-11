import type { Role } from './Role';

export interface User {
  readonly id: string;
  readonly name: string;
  /** Always the normalised (lower-case) address. */
  readonly email: string;
  readonly passwordHash: string;
  readonly role: Role;
  readonly createdAt: Date;
}
