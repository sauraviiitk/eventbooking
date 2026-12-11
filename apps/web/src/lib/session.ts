import type { AuthResponse } from '@event-booking/contracts';

const STORAGE_KEY = 'event-booking.session';

export type SignOutReason = 'logout' | 'expired';
type Listener = (current: AuthResponse | null, reason?: SignOutReason) => void;

/**
 * The signed-in user and token. Held in memory and mirrored to sessionStorage, so a reload
 * keeps the user signed in while closing the tab signs them out (see ADR 0005).
 */
function createSession() {
  let current: AuthResponse | null = null;
  const listeners = new Set<Listener>();
  const notify = (reason?: SignOutReason) => listeners.forEach((l) => l(current, reason));

  return {
    get: () => current,

    /** Loads a session saved earlier in this tab; call once at start-up. */
    restore(): AuthResponse | null {
      try {
        const stored = sessionStorage.getItem(STORAGE_KEY);
        current = stored ? (JSON.parse(stored) as AuthResponse) : null;
      } catch {
        current = null;
      }
      return current;
    },

    set(next: AuthResponse): void {
      current = next;
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      notify();
    },

    clear(reason: SignOutReason = 'logout'): void {
      current = null;
      sessionStorage.removeItem(STORAGE_KEY);
      notify(reason);
    },

    subscribe(listener: Listener): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const session = createSession();
