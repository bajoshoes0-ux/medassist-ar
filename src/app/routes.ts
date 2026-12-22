import {
  BellRing,
  Box,
  LayoutDashboard,
  Pill,
  ScanLine,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface AppRoute {
  path: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

export const appRoutes: AppRoute[] = [
  {
    path: '/',
    label: 'Dashboard',
    shortLabel: 'Home',
    description: 'Overview of the prototype and its modules.',
    icon: LayoutDashboard,
  },
  {
    path: '/scanner',
    label: 'Scanner',
    shortLabel: 'Scan',
    description: 'Camera, barcode and OCR recognition of medicine packaging.',
    icon: ScanLine,
  },
  {
    path: '/medicines',
    label: 'Medicines',
    shortLabel: 'Meds',
    description: 'Structured medication information from recognised products.',
    icon: Pill,
  },
  {
    path: '/ar',
    label: 'AR View',
    shortLabel: 'AR',
    description: 'Augmented visual guidance overlaid on the camera view.',
    icon: Box,
  },
  {
    path: '/reminders',
    label: 'Reminders',
    shortLabel: 'Remind',
    description: 'Personal medication reminder scheduling.',
    icon: BellRing,
  },
  {
    path: '/settings',
    label: 'Settings',
    shortLabel: 'Settings',
    description: 'Language, accessibility and application preferences.',
    icon: Settings,
  },
];
