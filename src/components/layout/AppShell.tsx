import { Suspense, useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { Palette, Wifi, WifiOff } from 'lucide-react';

import { appRoutes, getRouteMeta, isRouteActive, mobileNavRoutes } from '../../app/routes';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useLanguage } from '../../i18n/LanguageContext';
import { env } from '../../services/env';
import { cn } from '../../utils/cn';
import { Brand } from './Brand';
import { NotificationButton } from './NotificationButton';
import { PageLoading } from './PageLoading';
import { ProfileMenu } from './ProfileMenu';

function OnlineStatus({ className = 'inline-flex' }: { className?: string }) {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();
  return (
    <span
      className={cn(
        'items-center gap-1.5 rounded-full bg-surface-secondary px-2.5 py-1 text-caption font-medium text-text-secondary-strong',
        className,
      )}
      title={isOnline ? t('nav.online') : t('nav.offline')}
    >
      {isOnline ? (
        <Wifi aria-hidden="true" className="h-3.5 w-3.5 text-primary-dark" />
      ) : (
        <WifiOff aria-hidden="true" className="h-3.5 w-3.5 text-warning-strong" />
      )}
      {isOnline ? t('nav.online') : t('nav.offline')}
    </span>
  );
}

/**
 * Responsive application layout (PROMPT 03).
 *
 * - Desktop (>= lg / 1024px): left sidebar + top header + content column.
 * - Mobile and tablet (< lg): compact header + bottom navigation bar with
 *   a raised central Scanner action. Tablets deliberately use the bottom
 *   bar: at 768px a 272px sidebar would leave a cramped content column,
 *   while the bottom bar keeps targets thumb-reachable. See
 *   docs/ARCHITECTURE.md.
 */
export function AppShell() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const meta = getRouteMeta(pathname);
  const metaTitle = meta.titleKey ? t(meta.titleKey) : meta.title;
  const metaDescription = meta.descriptionKey ? t(meta.descriptionKey) : meta.description;
  const mainRef = useRef<HTMLElement>(null);
  const previousPathname = useRef(pathname);

  useEffect(() => {
    document.title = pathname === '/' ? env.appName : `${metaTitle} · ${env.appName}`;
  }, [metaTitle, pathname]);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:start-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-full focus:bg-primary-dark focus:px-5 focus:font-semibold focus:text-surface"
      >
        {t('nav.skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-border bg-surface px-4 py-5 lg:flex">
        <Brand className="px-2" />
        <nav aria-label={t('nav.primary')} className="mt-8">
          <ul className="space-y-1">
            {appRoutes.map((route) => {
              const active = isRouteActive(pathname, route.path);
              return (
                <li key={route.path}>
                  <NavLink
                    to={route.path}
                    end={route.path === '/'}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'relative flex min-h-12 items-center gap-3 rounded-lg px-3.5 text-body-sm font-medium transition',
                      active
                        ? 'bg-info-soft font-semibold text-primary-dark'
                        : 'text-text-secondary-strong hover:bg-surface-secondary hover:text-text-primary',
                    )}
                  >
                    {active ? (
                      <span
                        aria-hidden="true"
                        className="absolute start-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-full bg-primary-dark"
                      />
                    ) : null}
                    <route.icon aria-hidden="true" className="h-5 w-5 shrink-0" />
                    {t(route.labelKey)}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto space-y-3 border-t border-border pt-4">
          <Link
            to="/design-system"
            aria-current={pathname === '/design-system' ? 'page' : undefined}
            className="flex min-h-11 items-center gap-3 rounded-lg px-3.5 text-body-sm font-medium text-text-secondary-strong transition hover:bg-surface-secondary hover:text-primary-dark"
          >
            <Palette aria-hidden="true" className="h-5 w-5 shrink-0" />
            {t('nav.designSystem')}
          </Link>
          <div className="flex items-center gap-3 rounded-lg bg-surface-secondary px-3.5 py-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-dark text-body-sm font-bold text-surface"
            >
              G
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body-sm font-semibold">{t('nav.guest')}</span>
              <span className="block text-caption leading-tight text-text-secondary-strong">
                {t('nav.educationalPrototype')}
              </span>
            </span>
            <OnlineStatus />
          </div>
        </div>
      </aside>

      {/* Content column */}
      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="sticky top-0 z-20 border-b border-border bg-surface/95 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <Brand withCaption={false} className="lg:hidden" />
            <div className="hidden min-w-0 lg:block">
              <p className="type-h3 truncate">{metaTitle}</p>
              {metaDescription ? (
                <p className="truncate text-caption text-text-secondary-strong">
                  {metaDescription}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <OnlineStatus className="hidden md:inline-flex lg:hidden" />
              <NotificationButton />
              <ProfileMenu variant="full" />
            </div>
          </div>
        </header>

        <main
          id="main-content"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-36 outline-none sm:px-6 lg:px-8 lg:py-8 lg:pb-10"
        >
          <Suspense fallback={<PageLoading />}>
            <Outlet />
          </Suspense>
          <footer className="mt-10 border-t border-border pt-4">
            <Link
              to="/design-system"
              className="type-caption inline-flex min-h-11 items-center font-medium text-text-secondary-strong underline-offset-4 hover:text-primary-dark hover:underline"
            >
              {t('nav.designSystemShowcase')}
            </Link>
          </footer>
        </main>
      </div>

      {/* Mobile / tablet bottom navigation */}
      <nav
        aria-label={t('nav.primaryMobile')}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5 px-2">
          {mobileNavRoutes.map((route) => {
            const active = isRouteActive(pathname, route.path);
            const isScanner = route.path === '/scanner';
            return (
              <li key={route.path} className="flex justify-center">
                <NavLink
                  to={route.path}
                  end={route.path === '/'}
                  aria-label={isScanner ? t('nav.scanner') : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex min-h-16 w-full max-w-20 flex-col items-center justify-end gap-1 px-1 pt-2 pb-2 text-caption font-medium transition',
                    active ? 'text-primary-dark' : 'text-text-secondary-strong',
                  )}
                >
                  {isScanner ? (
                    <span
                      className={cn(
                        '-mt-7 flex h-14 w-14 items-center justify-center rounded-full text-surface shadow-raised ring-4 ring-background transition',
                        active ? 'bg-primary-darker' : 'bg-primary-dark',
                      )}
                    >
                      <route.icon aria-hidden="true" className="h-7 w-7" />
                    </span>
                  ) : (
                    <route.icon aria-hidden="true" className="h-6 w-6" />
                  )}
                  <span className={cn(active && 'font-semibold')}>{t(route.shortLabelKey)}</span>
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
