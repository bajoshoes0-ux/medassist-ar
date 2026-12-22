import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '../../utils/cn';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
}

const paddings = { none: '', sm: 'p-4', md: 'p-5', lg: 'p-6 sm:p-8' } as const;

export function Card({
  children,
  padding = 'md',
  interactive = false,
  className,
  ...rest
}: CardProps) {
  return (
    <section
      className={cn(
        'rounded-xl border border-border bg-surface shadow-card',
        paddings[padding],
        interactive
          ? 'transition hover:-translate-y-0.5 hover:border-accent hover:shadow-raised'
          : undefined,
        className,
      )}
      {...rest}
    >
      {children}
    </section>
  );
}
