import { Info } from 'lucide-react';
import { useLocation } from 'react-router';
import type { LoginRedirectState } from '@/auth/guards';
import { AuthLayout } from '@/layouts/AuthLayout';

export function LoginPage() {
  const state = useLocation().state as LoginRedirectState | null;
  const banner = state?.expired ? (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-info/30 bg-info-tint px-6 py-3"
    >
      <Info className="h-4 w-4 text-info" aria-hidden="true" />
      <span className="text-label-md">Your session expired. Please log in again.</span>
    </div>
  ) : undefined;

  return (
    <AuthLayout banner={banner}>
      <header className="flex flex-col gap-1">
        <h1 className="text-headline-md">Welcome back</h1>
        <p className="text-body-md text-on-surface-secondary">
          Log in to book and manage your tickets.
        </p>
      </header>
    </AuthLayout>
  );
}
