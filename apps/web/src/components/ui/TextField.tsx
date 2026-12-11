import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { type ComponentProps, type ReactNode, useId, useState } from 'react';
import { cn } from '@/lib/cn';

export interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Text shown inside the input on the left, e.g. "₹". */
  prefix?: string;
  /** A control inside the input on the right, e.g. a show-password toggle. */
  trailing?: ReactNode;
}

export const inputClasses = (invalid: boolean) =>
  cn(
    'w-full rounded-lg border bg-surface px-3 py-2 text-body-md text-on-surface',
    'placeholder:text-on-surface-muted focus:outline-none focus:ring-2 focus:ring-focus-ring focus:ring-offset-2',
    'disabled:cursor-not-allowed disabled:bg-background',
    invalid ? 'border-danger' : 'border-border focus:border-primary',
  );

/** A labelled input whose hint and error are announced by screen readers. */
export function TextField({
  label,
  hint,
  error,
  prefix,
  trailing,
  required,
  id,
  className,
  ...props
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={inputId} className="text-label-md text-on-surface">
        {label}
        {required && (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <div className="relative flex items-center">
        {prefix && (
          <span className="pointer-events-none absolute left-3 text-body-md text-on-surface-secondary">
            {prefix}
          </span>
        )}
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputClasses(Boolean(error)), prefix && 'pl-7', trailing ? 'pr-10' : null)}
          {...props}
        />
        {trailing && <div className="absolute right-2 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={errorId} className="flex items-center gap-1 text-body-sm text-danger">
          <CircleAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
      {hint && (
        <div id={hintId} className="text-body-sm text-on-surface-secondary">
          {hint}
        </div>
      )}
    </div>
  );
}

/** A TextField with a show/hide toggle. */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'trailing'>) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <TextField
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-on-surface-secondary hover:text-on-surface"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    />
  );
}
