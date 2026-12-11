import {
  Dialog as HeadlessDialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Shown above the title, e.g. a category pill. */
  eyebrow?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * An accessible modal: focus is trapped inside, Escape and the backdrop close it.
 * Centred on wider screens, a bottom sheet on phones.
 */
export function Dialog({
  open,
  onClose,
  title,
  eyebrow,
  description,
  children,
  className,
}: DialogProps) {
  return (
    <HeadlessDialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop className="fixed inset-0 bg-on-surface/50" />
      <div className="fixed inset-0 flex items-end justify-center sm:items-center sm:p-4">
        <DialogPanel
          className={cn(
            'flex max-h-[90vh] w-full flex-col gap-4 overflow-y-auto border border-border bg-surface p-6 shadow-xl',
            'rounded-t-xl sm:max-w-md sm:rounded-xl',
            className,
          )}
        >
          <header className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-2">
              {eyebrow}
              <DialogTitle className="text-headline-sm text-on-surface">{title}</DialogTitle>
              {description && (
                <div className="text-body-md text-on-surface-secondary">{description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-on-surface-secondary hover:bg-background hover:text-on-surface"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </header>
          {children}
        </DialogPanel>
      </div>
    </HeadlessDialog>
  );
}
