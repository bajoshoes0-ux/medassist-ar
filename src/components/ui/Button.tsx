import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { LoadingSpinner } from './LoadingSpinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

/*
 * Primary uses primary-dark (white text = 5.01:1); white on the brighter
 * primary is only 3.32:1, so `primary` is reserved for large/decorative
 * surfaces. See docs/DESIGN_SYSTEM.md.
 */
const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-dark text-surface shadow-card hover:bg-primary-darker active:bg-primary-darker',
  secondary:
    'border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary',
  ghost: 'text-primary-dark hover:bg-surface-secondary',
  danger: 'bg-error-strong text-surface shadow-card hover:brightness-110',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-11 px-3.5 text-body-sm sm:min-h-9',
  md: 'min-h-11 px-5 text-body-sm',
  lg: 'min-h-12 px-6 text-body',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  children,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition',
        'disabled:cursor-not-allowed disabled:opacity-55',
        variants[variant],
        sizes[size],
        fullWidth ? 'w-full' : undefined,
        className,
      )}
      {...rest}
    >
      {loading ? <LoadingSpinner size="sm" label="Please wait" className="text-current" /> : icon}
      {children}
    </button>
  );
}
