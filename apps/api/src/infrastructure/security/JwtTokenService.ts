import jwt from 'jsonwebtoken';
import type { AccessTokenPayload, TokenService } from '@/application/ports/TokenService';
import { Role } from '@/domain/user/Role';

const ALGORITHM = 'HS256';
const ROLES: readonly string[] = Object.values(Role);

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: jwt.SignOptions['expiresIn'],
  ) {}

  issue({ sub, role }: AccessTokenPayload): string {
    return jwt.sign({ role }, this.secret, {
      subject: sub,
      expiresIn: this.expiresIn,
      algorithm: ALGORITHM,
    });
  }

  verify(token: string): AccessTokenPayload | null {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
      if (typeof payload === 'string' || !payload.sub || !ROLES.includes(payload.role)) {
        return null;
      }
      return { sub: payload.sub, role: payload.role as Role };
    } catch {
      return null;
    }
  }
}
