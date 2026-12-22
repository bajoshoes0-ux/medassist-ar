import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

import { cn } from '../../utils/cn';

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'aria-label'
> {
  /** Required: icon-only controls must have an accessible name. */
  'aria-label': string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

const variants = {
  primary: 'bg-primary-dark text-surface shadow-card hover:bg-primary-darker',
  secondary:
    'border border-border bg-surface text-text-primary shadow-card hover:bg-surface-secondary',
  ghost: 'text-text-secondary-strong hover:bg-surface-secondary hover:text-text-primary',
} as const;

/* Minimum 44px touch target on every size. */
const sizes = { sm: 'h-11 w-11', md: 'h-11 w-11', lg: 'h-12 w-12' } as const;

export function IconButton({
  variant = 'ghost',
  size = 'md',
  children,
  className,
  type = 'button',
  ref,
  ...rest
}: IconButtonProps) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full transition',
        'disabled:cursor-not-allowed disabled:opacity-55',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
