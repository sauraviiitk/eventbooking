import type { AccessTokenPayload, TokenService } from '@/application/ports/TokenService';
import type { Role } from '@/domain/user/Role';

export class FakeTokenService implements TokenService {
  issue(payload: AccessTokenPayload): string {
    return `token:${payload.sub}:${payload.role}`;
  }

  verify(token: string): AccessTokenPayload | null {
    const [prefix, sub, role] = token.split(':');
    if (prefix !== 'token' || !sub || !role) return null;
    return { sub, role: role as Role };
  }
}
