import type { AuthResponse } from '@event-booking/contracts';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { session } from './session';

const priya: AuthResponse = {
  token: 'jwt-token',
  user: { id: 'u1', name: 'Priya Sharma', email: 'priya@example.com', role: 'USER' },
};

describe('session', () => {
  beforeEach(() => session.clear());

  it('starts signed out', () => {
    expect(session.get()).toBeNull();
  });

  it('keeps the signed-in user and token, mirrored to sessionStorage', () => {
    session.set(priya);

    expect(session.get()).toEqual(priya);
    expect(JSON.parse(sessionStorage.getItem('event-booking.session') ?? 'null')).toEqual(priya);
  });

  it('restores a session saved earlier in the same tab', () => {
    sessionStorage.setItem('event-booking.session', JSON.stringify(priya));

    expect(session.restore()).toEqual(priya);
  });

  it('ignores a corrupted stored session', () => {
    sessionStorage.setItem('event-booking.session', '{not json');

    expect(session.restore()).toBeNull();
  });

  it('clears both copies on sign out and notifies subscribers with the reason', () => {
    const listener = vi.fn();
    session.set(priya);
    const unsubscribe = session.subscribe(listener);

    session.clear('expired');

    expect(session.get()).toBeNull();
    expect(sessionStorage.getItem('event-booking.session')).toBeNull();
    expect(listener).toHaveBeenCalledWith(null, 'expired');
    unsubscribe();
  });
});
