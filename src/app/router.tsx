/* eslint-disable react-refresh/only-export-components -- route definitions, not components */
import { lazy } from 'react';
import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router';

import { AppShell } from '../components/layout/AppShell';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';

/* Route pages are code-split; AppShell shows a Skeleton loading state. */
const DashboardPage = lazy(() =>
  import('../features/dashboard/DashboardPage').then((module) => ({
    default: module.DashboardPage,
  })),
);
const ScannerPage = lazy(() =>
  import('../features/scanner/ScannerPage').then((module) => ({ default: module.ScannerPage })),
);
const MedicinesPage = lazy(() =>
  import('../features/medicines/MedicinesPage').then((module) => ({
    default: module.MedicinesPage,
  })),
);
const MedicineDetailPage = lazy(() =>
  import('../features/medicines/MedicineDetailPage').then((module) => ({
    default: module.MedicineDetailPage,
  })),
);
const ArPage = lazy(() =>
  import('../features/ar/ArPage').then((module) => ({ default: module.ArPage })),
);
const RemindersPage = lazy(() =>
  import('../features/reminders/RemindersPage').then((module) => ({
    default: module.RemindersPage,
  })),
);
const SettingsPage = lazy(() =>
  import('../features/settings/SettingsPage').then((module) => ({
    default: module.SettingsPage,
  })),
);
const DesignSystemPage = lazy(() =>
  import('../features/design-system/DesignSystemPage').then((module) => ({
    default: module.DesignSystemPage,
  })),
);
const FavoritesPage = lazy(() =>
  import('../features/user/FavoritesPage').then((module) => ({
    default: module.FavoritesPage,
  })),
);
const HistoryPage = lazy(() =>
  import('../features/user/HistoryPage').then((module) => ({ default: module.HistoryPage })),
);
const LoginPage = lazy(() =>
  import('../features/auth/AuthPages').then((module) => ({ default: module.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('../features/auth/AuthPages').then((module) => ({ default: module.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('../features/auth/AuthPages').then((module) => ({
    default: module.ForgotPasswordPage,
  })),
);
const ResetPasswordPage = lazy(() =>
  import('../features/auth/AuthPages').then((module) => ({
    default: module.ResetPasswordPage,
  })),
);
const NotFoundPage = lazy(() =>
  import('../components/shared/NotFoundPage').then((module) => ({
    default: module.NotFoundPage,
  })),
);

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'scanner', element: <ScannerPage /> },
      { path: 'medicines', element: <MedicinesPage /> },
      { path: 'medicines/:id', element: <MedicineDetailPage /> },
      { path: 'ar', element: <ArPage /> },
      {
        path: 'reminders',
        element: (
          <ProtectedRoute>
            <RemindersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'favorites',
        element: (
          <ProtectedRoute>
            <FavoritesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'history',
        element: (
          <ProtectedRoute>
            <HistoryPage />
          </ProtectedRoute>
        ),
      },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'design-system', element: <DesignSystemPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const router = createBrowserRouter(routes);

/** Memory router over the same route tree, for tests. */
export function createTestRouter(initialEntry = '/') {
  return createMemoryRouter(routes, { initialEntries: [initialEntry] });
}
