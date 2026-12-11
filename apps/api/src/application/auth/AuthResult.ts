import type { User } from '@/domain/user/User';

export interface AuthResult {
  user: User;
  token: string;
}
