import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

import { cn } from '../../utils/cn';

export interface DropdownOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface DropdownProps {
  label: string;
  options: DropdownOption[];
  value?: string;
  placeholder?: string;
  onValueChange: (value: string) => void;
  className?: string;
}

export function Dropdown({
  label,
  options,
  value,
  placeholder = 'Select an option',
  onValueChange,
  className,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const labelId = useId();
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const openMenu = () => {
    const index = options.findIndex((option) => option.value === value);
    setHighlighted(index >= 0 ? index : 0);
    setOpen(true);
  };

  const choose = (option: DropdownOption) => {
    if (option.disabled) return;
    onValueChange(option.value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const move = (delta: number) => {
    setHighlighted((current) => {
      let next = current;
      for (let i = 0; i < options.length; i += 1) {
        next = (next + delta + options.length) % options.length;
        if (!options[next]?.disabled) break;
      }
      return next;
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter')) {
      event.preventDefault();
      openMenu();
      return;
    }
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = options[highlighted];
      if (option) choose(option);
    }
  };

  return (
    <div ref={rootRef} className={cn('relative space-y-1.5', className)}>
      <span id={labelId} className="type-label block">
        {label}
      </span>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={menuId}
        aria-labelledby={labelId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-md border border-border bg-surface px-4 text-body shadow-card transition hover:border-accent"
      >
        <span className={selected ? 'text-text-primary' : 'text-text-secondary-strong'}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'h-5 w-5 shrink-0 text-text-secondary-strong transition',
            open ? 'rotate-180' : undefined,
          )}
        />
      </button>
      {open ? (
        <ul
          id={menuId}
          role="listbox"
          aria-labelledby={labelId}
          className="absolute right-0 left-0 z-30 mt-2 max-h-64 overflow-y-auto rounded-lg border border-border bg-surface p-1.5 shadow-raised"
        >
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  disabled={option.disabled}
                  onMouseEnter={() => setHighlighted(index)}
                  onClick={() => choose(option)}
                  className={cn(
                    'flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-start text-body-sm transition',
                    index === highlighted ? 'bg-surface-secondary' : undefined,
                    isSelected ? 'font-semibold text-primary-dark' : 'text-text-primary',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                  )}
                >
                  {option.label}
                  {isSelected ? <Check aria-hidden="true" className="h-4 w-4" /> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
