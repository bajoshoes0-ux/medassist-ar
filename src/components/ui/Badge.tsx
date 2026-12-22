import type { ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type BadgeVariant = 'primary' | 'neutral' | 'success' | 'warning' | 'error' | 'info';

export interface BadgeProps {
  variant?: BadgeVariant;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/* Soft background + "-strong" text keeps every variant above 4.5:1. */
const variants: Record<BadgeVariant, string> = {
  primary: 'bg-info-soft text-primary-dark ring-accent',
  neutral: 'bg-surface-secondary text-text-secondary-strong ring-border',
  success: 'bg-success-soft text-success-strong ring-success/30',
  warning: 'bg-warning-soft text-warning-strong ring-warning/40',
  error: 'bg-error-soft text-error-strong ring-error/30',
  info: 'bg-info-soft text-primary-dark ring-accent',
};

export function Badge({ variant = 'primary', icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-semibold ring-1',
        variants[variant],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
