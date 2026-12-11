import type { AuthResponse, EventDto, Paginated, UserDto } from '@event-booking/contracts';
import type { AuthResult } from '@/application/auth/AuthResult';
import type { Page } from '@/application/shared/Page';
import type { Event } from '@/domain/event/Event';
import { Money } from '@/domain/shared/Money';
import type { User } from '@/domain/user/User';

/** Never exposes the password hash. */
export function toUserDto(user: User): UserDto {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function toAuthResponse({ user, token }: AuthResult): AuthResponse {
  return { user: toUserDto(user), token };
}

/** Money leaves the API as a rupee string; paise are included for exact client-side maths. */
export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    price: Money.fromPaise(event.pricePaise).toRupees(),
    pricePaise: event.pricePaise,
    seatsAvailable: event.seatsAvailable,
  };
}

export function toPage<T, D>(page: Page<T>, present: (item: T) => D): Paginated<D> {
  return { data: page.data.map(present), page: page.page, limit: page.limit, total: page.total };
}
