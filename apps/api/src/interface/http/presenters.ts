import type { AuthResponse, UserDto } from '@event-booking/contracts';
import type { AuthResult } from '@/application/auth/AuthResult';
import type { User } from '@/domain/user/User';

/** Never exposes the password hash. */
export function toUserDto(user: User): UserDto {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function toAuthResponse({ user, token }: AuthResult): AuthResponse {
  return { user: toUserDto(user), token };
}
