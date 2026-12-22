import { useId } from 'react';
import { Bell, BellOff } from 'lucide-react';

import { IconButton } from '../ui/IconButton';
import { usePopover } from './usePopover';

/**
 * Notification bell with an honest empty-state panel.
 * There is no notification system yet, so there is deliberately no badge
 * count and no invented notifications.
 */
export function NotificationButton() {
  const { open, setOpen, rootRef, triggerRef } = usePopover();
  const panelId = useId();

  return (
    <div ref={rootRef} className="relative">
      <IconButton
        ref={triggerRef}
        aria-label="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        variant="secondary"
        onClick={() => setOpen(!open)}
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
      </IconButton>
      {open ? (
        <div
          id={panelId}
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-4 shadow-raised"
        >
          <h2 className="type-h3">Notifications</h2>
          <div className="mt-3 flex flex-col items-center gap-2 rounded-lg bg-surface-secondary px-4 py-6 text-center">
            <BellOff aria-hidden="true" className="h-7 w-7 text-primary-dark" />
            <p className="type-body-sm font-semibold">No notifications yet</p>
            <p className="type-caption">
              Reminder notifications will appear here in a later prompt. Nothing is scheduled yet.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
