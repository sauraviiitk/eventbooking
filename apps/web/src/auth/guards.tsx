import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { ForbiddenPage } from '@/pages/ForbiddenPage';
import { session } from '@/lib/session';
import { useAuth } from './useAuth';

export interface LoginRedirectState {
  /** Where to return after logging in. */
  from?: string;
  expired?: boolean;
}

/** Sends signed-out visitors to the login page, remembering where they were going. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    const state: LoginRedirectState = {
      from: `${location.pathname}${location.search}`,
      expired: session.lastSignOutReason() === 'expired',
    };
    return <Navigate to="/login" replace state={state} />;
  }
  return children;
}

/** The UI hides admin links from users, but the API is the real gate; this explains a 403. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <ForbiddenPage />;
}

/** Login and register are for signed-out visitors; once signed in, go where they were headed. */
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const state = useLocation().state as LoginRedirectState | null;
  return user ? <Navigate to={state?.from ?? '/'} replace /> : children;
}
