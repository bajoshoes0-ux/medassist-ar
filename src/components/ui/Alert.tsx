import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

import { cn } from '../../utils/cn';
import { IconButton } from './IconButton';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const styles: Record<AlertVariant, { box: string; icon: typeof Info }> = {
  info: { box: 'border-accent bg-info-soft text-text-primary', icon: Info },
  success: { box: 'border-success/40 bg-success-soft text-text-primary', icon: CircleCheck },
  warning: { box: 'border-warning/50 bg-warning-soft text-text-primary', icon: TriangleAlert },
  error: { box: 'border-error/40 bg-error-soft text-text-primary', icon: CircleAlert },
};

export function Alert({ variant = 'info', title, children, onDismiss, className }: AlertProps) {
  const { box, icon: Icon } = styles[variant];
  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-lg border p-4', box, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title ? <p className="type-label">{title}</p> : null}
        <div className="type-body-sm">{children}</div>
      </div>
      {onDismiss ? (
        <IconButton aria-label="Dismiss" onClick={onDismiss} className="-m-2">
          <X aria-hidden="true" className="h-5 w-5" />
        </IconButton>
      ) : null}
    </div>
  );
}
