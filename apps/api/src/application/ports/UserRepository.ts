import type { Email } from '@/domain/user/Email';
import type { Role } from '@/domain/user/Role';
import type { User } from '@/domain/user/User';

export interface NewUser {
  name: string;
  email: Email;
  passwordHash: string;
  role: Role;
}

export interface UserRepository {
  findByEmail(email: Email): Promise<User | null>;
  /** Throws EmailAlreadyRegisteredError if the email is taken (the store is the final guard). */
  create(user: NewUser): Promise<User>;
}
