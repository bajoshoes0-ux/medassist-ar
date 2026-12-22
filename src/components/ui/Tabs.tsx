import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  ariaLabel: string;
  defaultTabId?: string;
  /** Controlled active tab id (e.g. synced with a URL search param). */
  activeId?: string;
  onActiveIdChange?: (id: string) => void;
  className?: string;
}

export function Tabs({
  items,
  ariaLabel,
  defaultTabId,
  activeId: controlledActiveId,
  onActiveIdChange,
  className,
}: TabsProps) {
  const [uncontrolledActiveId, setUncontrolledActiveId] = useState(defaultTabId ?? items[0]?.id);
  const activeId = controlledActiveId ?? uncontrolledActiveId;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId),
  );

  const selectTab = (index: number, focus = false) => {
    const item = items[index];
    if (!item) return;
    setUncontrolledActiveId(item.id);
    onActiveIdChange?.(item.id);
    if (focus) tabRefs.current[index]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null;
    if (event.key === 'ArrowRight') next = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    if (next !== null) {
      event.preventDefault();
      selectTab(next, true);
    }
  };

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="flex gap-1 overflow-x-auto rounded-full border border-border bg-surface-secondary p-1"
      >
        {items.map((item, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`tabpanel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => selectTab(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
              className={cn(
                'min-h-11 flex-1 rounded-full px-4 text-body-sm font-semibold whitespace-nowrap transition',
                selected
                  ? 'bg-surface text-primary-dark shadow-card'
                  : 'text-text-secondary-strong hover:text-text-primary',
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item, index) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`tabpanel-${item.id}`}
          aria-labelledby={`tab-${item.id}`}
          hidden={index !== activeIndex}
          className="pt-4"
        >
          {/* Only the active panel mounts, so heavy/lazy tab content
              (e.g. OCR) loads on open and cleans up on leave. */}
          {index === activeIndex ? item.content : null}
        </div>
      ))}
    </div>
  );
}
