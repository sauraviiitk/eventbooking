import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const TONES = {
  danger: { box: 'border-danger/30 bg-danger-tint text-danger', Icon: CircleAlert },
  warning: { box: 'border-warning/30 bg-warning-tint text-warning', Icon: TriangleAlert },
  info: { box: 'border-info/30 bg-info-tint text-info', Icon: Info },
  success: { box: 'border-success/30 bg-success-tint text-success', Icon: CircleCheck },
} as const;

export interface AlertProps {
  tone?: keyof typeof TONES;
  title: string;
  children?: ReactNode;
  className?: string;
}

/** An inline message; danger alerts are announced immediately. */
export function Alert({ tone = 'danger', title, children, className }: AlertProps) {
  const { box, Icon } = TONES[tone];
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-lg border p-3', box, className)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="text-label-lg">{title}</p>
        {children && <div className="text-body-md text-on-surface-secondary">{children}</div>}
      </div>
    </div>
  );
}
