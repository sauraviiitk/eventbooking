import { type RegisterRequest, registerRequestSchema } from '@event-booking/contracts';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Circle, CircleCheck } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useLocation } from 'react-router';
import { authApi } from '@/api/auth';
import { useAuth } from '@/auth/useAuth';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { PasswordField, TextField } from '@/components/ui/TextField';
import { AuthLayout } from '@/layouts/AuthLayout';
import { cn } from '@/lib/cn';

/** The same rules as the API's password schema, shown as a live checklist. */
const PASSWORD_RULES = [
  { label: 'At least 8 characters', met: (p: string) => p.length >= 8 },
  { label: 'Contains a letter', met: (p: string) => /[A-Za-z]/.test(p) },
  { label: 'Contains a number', met: (p: string) => /\d/.test(p) },
];

function PasswordChecklist({ password }: { password: string }) {
  return (
    <ul className="flex flex-col gap-1 pt-1">
      {PASSWORD_RULES.map(({ label, met }) => {
        const done = met(password);
        const Icon = done ? CircleCheck : Circle;
        return (
          <li
            key={label}
            className={cn(
              'flex items-center gap-1.5',
              done ? 'text-success' : 'text-on-surface-secondary',
            )}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {label}
            <span className="sr-only">{done ? '(done)' : '(not yet)'}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function RegisterPage() {
  const location = useLocation();
  const { signIn } = useAuth();
  const form = useForm<RegisterRequest>({
    resolver: zodResolver(registerRequestSchema),
    defaultValues: { name: '', email: '', password: '' },
  });
  const password = useWatch({ control: form.control, name: 'password' });
  const register = useMutation({
    mutationFn: authApi.register,
    onSuccess: signIn,
    onError: (error) => {
      if (error.code === 'EMAIL_TAKEN') form.setError('email', { message: error.message });
    },
  });
  const { errors } = form.formState;
  const emailTaken = register.error?.code === 'EMAIL_TAKEN';

  return (
    <AuthLayout>
      <header className="flex flex-col gap-1">
        <h1 className="text-headline-md">Create your account</h1>
        <p className="text-body-md text-on-surface-secondary">It takes less than a minute.</p>
      </header>

      {register.error && !emailTaken && <Alert title={register.error.message} />}

      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={form.handleSubmit((values) => register.mutate(values))}
      >
        <TextField
          label="Full name"
          autoComplete="name"
          placeholder="Priya Sharma"
          required
          error={errors.name?.message}
          {...form.register('name')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
          error={errors.email?.message}
          hint={
            emailTaken ? (
              <Link to="/login" state={location.state} className="text-label-md text-primary">
                Log in instead
              </Link>
            ) : undefined
          }
          {...form.register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          placeholder="Create a password"
          required
          error={errors.password?.message}
          hint={<PasswordChecklist password={password} />}
          {...form.register('password')}
        />
        <Button
          type="submit"
          className="w-full"
          loading={register.isPending}
          loadingText="Creating account…"
        >
          Create account
        </Button>
      </form>

      <footer className="border-t border-border pt-4 text-center text-body-md text-on-surface-secondary">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="text-label-lg text-primary hover:text-primary-hover"
        >
          Log in
        </Link>
      </footer>
    </AuthLayout>
  );
}
