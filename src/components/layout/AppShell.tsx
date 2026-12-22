import { NavLink, Outlet } from 'react-router';
import { HeartPulse, Wifi, WifiOff } from 'lucide-react';

import { appRoutes } from '../../app/routes';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { env } from '../../services/env';
import { cn } from '../../utils/cn';

export function AppShell() {
  const isOnline = useOnlineStatus();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-3" aria-label={`${env.appName} home`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-dark text-surface shadow-card">
              <HeartPulse aria-hidden="true" className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-body leading-tight font-bold">{env.appName}</span>
              <span className="block text-caption text-text-secondary-strong">
                Educational prototype
              </span>
            </span>
          </NavLink>

          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-surface-secondary px-2.5 py-1 text-caption font-medium text-text-secondary-strong"
            title={isOnline ? 'Online' : 'Offline'}
          >
            {isOnline ? (
              <Wifi aria-hidden="true" className="h-3.5 w-3.5 text-primary-dark" />
            ) : (
              <WifiOff aria-hidden="true" className="h-3.5 w-3.5 text-warning-strong" />
            )}
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        <nav
          aria-label="Primary"
          className="mx-auto hidden max-w-5xl gap-1 px-4 pb-3 sm:flex sm:px-6"
        >
          {appRoutes.map((route) => (
            <NavLink
              key={route.path}
              to={route.path}
              end={route.path === '/'}
              className={({ isActive }) =>
                cn(
                  'inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 py-2 text-body-sm font-medium transition',
                  isActive
                    ? 'bg-primary-dark text-surface shadow-card'
                    : 'text-text-secondary-strong hover:bg-surface-secondary hover:text-primary-dark',
                )
              }
            >
              <route.icon aria-hidden="true" className="h-4 w-4" />
              {route.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-28 sm:px-6 sm:pb-10">
        <Outlet />
        <footer className="mt-10 border-t border-border pt-4">
          <NavLink
            to="/design-system"
            className="type-caption inline-flex min-h-11 items-center font-medium text-text-secondary-strong underline-offset-4 hover:text-primary-dark hover:underline"
          >
            Design system showcase
          </NavLink>
        </footer>
      </main>

      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <ul className="grid grid-cols-6">
          {appRoutes.map((route) => (
            <li key={route.path}>
              <NavLink
                to={route.path}
                end={route.path === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-caption font-medium transition',
                    isActive ? 'text-primary-dark' : 'text-text-secondary-strong',
                  )
                }
              >
                <route.icon aria-hidden="true" className="h-5 w-5" />
                {route.shortLabel}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
