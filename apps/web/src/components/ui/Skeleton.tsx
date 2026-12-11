import { cn } from '@/lib/cn';

/** A pale placeholder block in the shape of content that is loading. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('animate-shimmer rounded-lg bg-border', className)} />
  );
}
