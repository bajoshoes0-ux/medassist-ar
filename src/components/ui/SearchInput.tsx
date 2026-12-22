import { useId, useRef, type InputHTMLAttributes, type KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';

import { cn } from '../../utils/cn';

export interface SearchInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'onChange'
> {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  hideLabel?: boolean;
}

export function SearchInput({
  label,
  value,
  onValueChange,
  hideLabel = false,
  id,
  className,
  onKeyDown,
  ...rest
}: SearchInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && value) {
      event.preventDefault();
      onValueChange('');
    }
    onKeyDown?.(event);
  };

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className={cn('type-label block', hideLabel ? 'sr-only' : undefined)}
      >
        {label}
      </label>
      <div className="relative">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-text-secondary-strong"
        />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className={cn(
            'min-h-12 w-full rounded-full border border-border bg-surface pr-12 pl-11 text-body text-text-primary shadow-card transition',
            'placeholder:text-text-secondary-strong hover:border-accent',
            'focus:border-primary-dark focus:outline-none focus-visible:outline-3 focus-visible:outline-primary-dark',
            '[&::-webkit-search-cancel-button]:hidden',
            className,
          )}
          {...rest}
        />
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onValueChange('');
              inputRef.current?.focus();
            }}
            className="absolute top-1/2 right-1 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-text-secondary-strong transition hover:bg-surface-secondary hover:text-text-primary"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
