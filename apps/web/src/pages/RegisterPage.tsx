import { AuthLayout } from '@/layouts/AuthLayout';

export function RegisterPage() {
  return (
    <AuthLayout>
      <header className="flex flex-col gap-1">
        <h1 className="text-headline-md">Create your account</h1>
        <p className="text-body-md text-on-surface-secondary">It takes less than a minute.</p>
      </header>
    </AuthLayout>
  );
}
