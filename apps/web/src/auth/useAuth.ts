import { useSyncExternalStore } from 'react';
import { session } from '@/lib/session';

/** The signed-in user, kept in sync with the session store. */
export function useAuth() {
  const current = useSyncExternalStore(session.subscribe, session.get, session.get);
  return {
    user: current?.user ?? null,
    isAdmin: current?.user.role === 'ADMIN',
    signIn: session.set,
    signOut: () => session.clear('logout'),
  };
}
