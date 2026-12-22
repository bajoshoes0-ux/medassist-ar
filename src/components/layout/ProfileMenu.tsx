import { useId } from 'react';
import { Link } from 'react-router';
import { ChevronDown, Palette, Settings } from 'lucide-react';

import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/cn';
import { usePopover } from './usePopover';

export interface ProfileMenuProps {
  /** `full` shows name + caption beside the avatar (desktop header). */
  variant?: 'compact' | 'full';
}

/**
 * Guest profile menu. There are no accounts yet, so the profile is an
 * honest generic guest — no invented identity. On mobile this menu is
 * also how Settings is reached.
 */
export function ProfileMenu({ variant = 'compact' }: ProfileMenuProps) {
  const { t } = useLanguage();
  const { open, setOpen, close, rootRef, triggerRef } = usePopover();
  const menuId = useId();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t('nav.guestProfileMenu')}
        onClick={() => setOpen(!open)}
        className={cn(
          'inline-flex min-h-11 items-center gap-2.5 rounded-full border border-border bg-surface py-1 ps-1 pe-2.5 shadow-card transition hover:bg-surface-secondary',
          variant === 'compact' ? 'sm:pe-3' : 'pe-3',
        )}
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-dark text-body-sm font-bold text-surface"
        >
          G
        </span>
        {variant === 'full' ? (
          <span className="hidden text-start md:block">
            <span className="block text-body-sm leading-tight font-semibold">{t('nav.guest')}</span>
            <span className="block text-caption leading-tight text-text-secondary-strong">
              {t('nav.educationalPrototype')}
            </span>
          </span>
        ) : null}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            'hidden h-4 w-4 text-text-secondary-strong transition sm:block',
            open && 'rotate-180',
          )}
        />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={t('nav.guestProfile')}
          className="absolute end-0 z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-2 shadow-raised"
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="text-body-sm font-semibold">{t('nav.guest')}</p>
            <p className="type-caption">{t('nav.noAccountYet')}</p>
          </div>
          <Link
            role="menuitem"
            to="/settings"
            onClick={close}
            className="mt-1 flex min-h-11 items-center gap-3 rounded-lg px-3 text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
          >
            <Settings aria-hidden="true" className="h-5 w-5 text-primary-dark" />
            {t('nav.settings')}
          </Link>
          <Link
            role="menuitem"
            to="/design-system"
            onClick={close}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
          >
            <Palette aria-hidden="true" className="h-5 w-5 text-primary-dark" />
            {t('nav.designSystem')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
