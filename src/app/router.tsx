import { createBrowserRouter } from 'react-router';

import { AppShell } from '../components/layout/AppShell';
import { ArPage } from '../features/ar/ArPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { MedicinesPage } from '../features/medicines/MedicinesPage';
import { RemindersPage } from '../features/reminders/RemindersPage';
import { ScannerPage } from '../features/scanner/ScannerPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { DesignSystemPage } from '../features/design-system/DesignSystemPage';
import { NotFoundPage } from '../components/shared/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'scanner', element: <ScannerPage /> },
      { path: 'medicines', element: <MedicinesPage /> },
      { path: 'ar', element: <ArPage /> },
      { path: 'reminders', element: <RemindersPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: 'design-system', element: <DesignSystemPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
