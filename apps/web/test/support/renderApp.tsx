import type { AuthResponse, RoleDto } from '@event-booking/contracts';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { routes } from '@/app/routes';
import { session } from '@/lib/session';

export const PRIYA: AuthResponse = {
  token: 'user-token',
  user: { id: 'user-1', name: 'Priya Sharma', email: 'priya@example.com', role: 'USER' },
};

export const ADMIN: AuthResponse = {
  token: 'admin-token',
  user: { id: 'admin-1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' },
};

export interface RenderAppOptions {
  /** Who is signed in; null for a signed-out visitor. */
  as?: AuthResponse | RoleDto | null;
}

/** Renders the real routes at a URL, with a fresh query cache and the given session. */
export function renderApp(url: string, { as = 'USER' }: RenderAppOptions = {}) {
  session.clear();
  const signedIn = as === 'USER' ? PRIYA : as === 'ADMIN' ? ADMIN : as;
  if (signedIn) session.set(signedIn);

  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient };
}
