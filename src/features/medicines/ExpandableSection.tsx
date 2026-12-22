import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';

/**
 * Accessible expandable section for secondary detail (PROMPT 09).
 *
 * The toggle is a real <button> inside the heading, so it is keyboard
 * operable (Tab to reach, Enter/Space to toggle) and exposes
 * `aria-expanded` / `aria-controls`. Safety and uncertainty information
 * must never live only inside a collapsed section — this is for metadata
 * and "how to read this page" elaboration.
 */
export function ExpandableSection({
  title,
  description,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const headingId = useId();

  return (
    <Card padding="none" className="overflow-hidden">
      <h2 id={headingId} className="type-h3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="flex min-h-11 w-full items-center justify-between gap-3 px-5 py-4 text-start transition hover:bg-surface-secondary"
        >
          <span className="min-w-0">
            <span className="block break-words">{title}</span>
            {description ? (
              <span className="type-body-sm mt-0.5 block font-normal text-text-secondary-strong">
                {description}
              </span>
            ) : null}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn('h-5 w-5 shrink-0 text-primary-dark transition', open && 'rotate-180')}
          />
        </button>
      </h2>
      {open ? (
        <div
          id={panelId}
          role="region"
          aria-labelledby={headingId}
          className="border-t border-border px-5 py-4"
        >
          {children}
        </div>
      ) : null}
    </Card>
  );
}
