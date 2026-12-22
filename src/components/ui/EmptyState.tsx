import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '../../utils/cn';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-surface-secondary/60 px-6 py-10 text-center',
        className,
      )}
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface text-primary-dark shadow-card">
        <Icon aria-hidden="true" className="h-7 w-7" />
      </span>
      <h3 className="type-h3">{title}</h3>
      {description ? (
        <p className="type-body-sm max-w-sm text-text-secondary-strong">{description}</p>
      ) : null}
      {action}
    </div>
  );
}
