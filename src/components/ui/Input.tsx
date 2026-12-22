import { useId, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
  icon?: ReactNode;
}

export function Input({
  label,
  helperText,
  error,
  icon,
  id,
  required,
  className,
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [helperId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="type-label block">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-error-strong">
            {' *'}
          </span>
        ) : null}
      </label>
      <div className="relative">
        {icon ? (
          <span className="pointer-events-none absolute top-1/2 start-3.5 -translate-y-1/2 text-text-secondary-strong">
            {icon}
          </span>
        ) : null}
        <input
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-h-12 w-full rounded-md border bg-surface px-4 text-body text-text-primary shadow-card transition',
            'placeholder:text-text-secondary-strong',
            'focus:border-primary-dark focus:outline-none focus-visible:outline-3 focus-visible:outline-primary-dark',
            'disabled:cursor-not-allowed disabled:bg-surface-secondary disabled:opacity-70',
            error ? 'border-error-strong' : 'border-border hover:border-accent',
            icon ? 'ps-11' : undefined,
            className,
          )}
          {...rest}
        />
      </div>
      {helperText ? (
        <p id={helperId} className="type-caption">
          {helperText}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-body-sm font-medium text-error-strong">
          {error}
        </p>
      ) : null}
    </div>
  );
}
