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
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <NavLink to="/" className="flex items-center gap-3" aria-label={`${env.appName} home`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white">
              <HeartPulse aria-hidden="true" className="h-6 w-6" />
            </span>
            <span>
              <span className="block font-bold leading-tight">{env.appName}</span>
              <span className="block text-xs text-slate-500">Educational prototype</span>
            </span>
          </NavLink>

          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
            title={isOnline ? 'Online' : 'Offline'}
          >
            {isOnline ? (
              <Wifi aria-hidden="true" className="h-3.5 w-3.5 text-teal-700" />
            ) : (
              <WifiOff aria-hidden="true" className="h-3.5 w-3.5 text-amber-600" />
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
                  'inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition',
                  isActive
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800',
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
      </main>

      <nav
        aria-label="Primary mobile"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
      >
        <ul className="grid grid-cols-6">
          {appRoutes.map((route) => (
            <li key={route.path}>
              <NavLink
                to={route.path}
                end={route.path === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-medium transition',
                    isActive ? 'text-teal-700' : 'text-slate-500',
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
