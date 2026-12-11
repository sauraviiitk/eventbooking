import type { Role } from '@/domain/user/Role';

/** The only claims an access token carries: who the caller is and what they may do. */
export interface AccessTokenPayload {
  sub: string;
  role: Role;
}

export interface TokenService {
  issue(payload: AccessTokenPayload): string;
  /** Returns null for a token that is malformed, tampered with or expired. */
  verify(token: string): AccessTokenPayload | null;
}
