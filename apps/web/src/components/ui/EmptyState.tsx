import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  Icon: LucideIcon;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: 'neutral' | 'danger';
}

export function EmptyState({ Icon, title, children, action, tone = 'neutral' }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border px-6 py-12 text-center',
        tone === 'danger' ? 'border-danger/30 bg-danger-tint' : 'border-border bg-surface',
      )}
    >
      <span
        className={cn(
          'inline-flex h-12 w-12 items-center justify-center rounded-full',
          tone === 'danger' ? 'bg-surface text-danger' : 'bg-primary-tint text-primary',
        )}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="text-headline-sm text-on-surface">{title}</h2>
      {children && <p className="max-w-sm text-body-md text-on-surface-secondary">{children}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
