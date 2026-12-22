import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * Shared open/close behaviour for header popovers (notifications, profile):
 * closes on outside pointer down, on Escape (returning focus to the
 * trigger) and on route change (open state is keyed to the pathname).
 */
export function usePopover() {
  const { pathname } = useLocation();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const open = openForPath === pathname;
  const setOpen = useCallback(
    (value: boolean) => setOpenForPath(value ? pathname : null),
    [pathname],
  );
  const close = useCallback(() => setOpenForPath(null), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpenForPath(null);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenForPath(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return { open, setOpen, close, rootRef, triggerRef };
}
