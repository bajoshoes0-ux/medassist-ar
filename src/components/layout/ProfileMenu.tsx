import { useId } from 'react';
import { Link } from 'react-router';
import { ChevronDown, Heart, History, LogIn, LogOut, Palette, Settings } from 'lucide-react';

import { useAuth } from '../../features/auth/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { cn } from '../../utils/cn';
import { usePopover } from './usePopover';

export interface ProfileMenuProps {
  /** `full` shows name + caption beside the avatar (desktop header). */
  variant?: 'compact' | 'full';
}

/**
 * Profile menu (PROMPT 12). Signed in via Supabase it shows the account
 * email and sign-out; otherwise an honest generic guest (local/demo
 * mode) with a sign-in link that explains setup. On mobile this menu is
 * also how Settings, Favorites and Scan history are reached.
 */
export function ProfileMenu({ variant = 'compact' }: ProfileMenuProps) {
  const { t } = useLanguage();
  const { user, configured, signOut } = useAuth();
  const { open, setOpen, close, rootRef, triggerRef } = usePopover();
  const displayName = user?.email ?? t('nav.guest');
  const avatarLetter = (user?.email?.[0] ?? 'G').toUpperCase();
  const menuId = useId();

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={user ? `${t('nav.account')}: ${user.email}` : t('nav.guestProfileMenu')}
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
          {avatarLetter}
        </span>
        {variant === 'full' ? (
          <span className="hidden text-start md:block">
            <span className="block max-w-44 truncate text-body-sm leading-tight font-semibold">
              {displayName}
            </span>
            <span className="block text-caption leading-tight text-text-secondary-strong">
              {user ? t('data.privateBadge') : t('nav.educationalPrototype')}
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
          aria-label={user ? t('nav.account') : t('nav.guestProfile')}
          className="absolute end-0 z-30 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-surface p-2 shadow-raised"
        >
          <div className="border-b border-border px-3 py-2.5">
            <p className="text-body-sm font-semibold break-all">{displayName}</p>
            <p className="type-caption">{user ? t('data.privateNotice') : t('nav.noAccountYet')}</p>
          </div>
          <Link
            role="menuitem"
            to="/favorites"
            onClick={close}
            className="mt-1 flex min-h-11 items-center gap-3 rounded-lg px-3 text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
          >
            <Heart aria-hidden="true" className="h-5 w-5 text-primary-dark" />
            {t('nav.favorites')}
          </Link>
          <Link
            role="menuitem"
            to="/history"
            onClick={close}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
          >
            <History aria-hidden="true" className="h-5 w-5 text-primary-dark" />
            {t('nav.history')}
          </Link>
          <Link
            role="menuitem"
            to="/settings"
            onClick={close}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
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
          {user ? (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                void signOut().catch(() => undefined);
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-start text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
            >
              <LogOut aria-hidden="true" className="h-5 w-5 text-primary-dark" />
              {t('nav.signOut')}
            </button>
          ) : (
            <Link
              role="menuitem"
              to="/login"
              onClick={close}
              className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-body-sm font-medium transition hover:bg-surface-secondary hover:text-primary-dark"
            >
              <LogIn aria-hidden="true" className="h-5 w-5 text-primary-dark" />
              {configured ? t('nav.signIn') : `${t('nav.signIn')} (${t('auth.localModeTitle')})`}
            </Link>
          )}
        </div>
      ) : null}
    </div>
  );
}
