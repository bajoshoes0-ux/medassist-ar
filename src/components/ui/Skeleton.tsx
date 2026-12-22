import { cn } from '../../utils/cn';

export interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle';
}

const variants = {
  text: 'h-4 rounded-sm',
  rect: 'rounded-lg',
  circle: 'rounded-full',
} as const;

/** Decorative loading placeholder; announce loading via a status elsewhere. */
export function Skeleton({ className, variant = 'rect' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse bg-surface-secondary', variants[variant], className)}
    />
  );
}
