import { QueryClient } from '@tanstack/react-query';
import type { ApiError } from '@/lib/api';

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
  }
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        // Client errors will not fix themselves; only retry network and server failures.
        retry: (count, error) => count < 2 && (error.status === 0 || error.status >= 500),
      },
    },
  });
}
