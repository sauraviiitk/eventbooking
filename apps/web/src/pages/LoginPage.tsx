import { type LoginRequest, loginRequestSchema } from '@event-booking/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { authApi } from '@/api/auth';
import type { LoginRedirectState } from '@/auth/guards';
import { useAuth } from '@/auth/useAuth';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { PasswordField, TextField } from '@/components/ui/TextField';
import { AuthLayout } from '@/layouts/AuthLayout';

export function LoginPage() {
  const location = useLocation();
  const state = location.state as LoginRedirectState | null;
  const { signIn } = useAuth();
  const form = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema),
    defaultValues: { email: '', password: '' },
  });
  // Signing in re-renders the route guard, which returns the user to where they were headed.
  const login = useMutation({ mutationFn: authApi.login, onSuccess: signIn });
  const { errors } = form.formState;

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

      {login.error && <Alert title={login.error.message} />}

      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit((values) => login.mutate(values))}
      >
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          error={errors.email?.message}
          {...form.register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          required
          error={errors.password?.message}
          {...form.register('password')}
        />
        <Button
          type="submit"
          className="w-full"
          loading={login.isPending}
          loadingText="Logging in…"
        >
          Log in
        </Button>
      </form>

      <footer className="border-t border-border pt-4 text-center text-body-md text-on-surface-secondary">
        New here?{' '}
        <Link
          to="/register"
          state={location.state}
          className="text-label-lg text-primary hover:text-primary-hover"
        >
          Create an account
        </Link>
      </footer>
    </AuthLayout>
  );
}
