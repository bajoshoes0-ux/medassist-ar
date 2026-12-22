import {
  BellRing,
  Box,
  LayoutDashboard,
  Pill,
  ScanLine,
  Settings,
  type LucideIcon,
} from 'lucide-react';

/**
 * Single source of truth for navigation (PROMPT 03).
 * The desktop sidebar, mobile bottom bar, header title, document title and
 * dashboard module cards all consume this config — navigation logic is
 * never duplicated per surface.
 */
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
    label: 'My Medicines',
    shortLabel: 'Medicines',
    description: 'Structured medication information from recognised products.',
    icon: Pill,
  },
  {
    path: '/ar',
    label: 'AR Experience',
    shortLabel: 'AR',
    description: 'Augmented visual guidance overlaid on the camera view.',
    icon: Box,
  },
  {
    path: '/reminders',
    label: 'Reminders',
    shortLabel: 'Reminders',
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

function routeByPath(path: string): AppRoute {
  const route = appRoutes.find((candidate) => candidate.path === path);
  if (!route) throw new Error(`Unknown app route: ${path}`);
  return route;
}

/**
 * Mobile bottom bar order: the Scanner sits in the centre as the primary
 * action. Settings is reached on mobile via the profile menu in the
 * compact header, so all six sections stay reachable without cramping
 * six labels into 360px.
 */
export const mobileNavRoutes: AppRoute[] = [
  routeByPath('/'),
  routeByPath('/medicines'),
  routeByPath('/scanner'),
  routeByPath('/ar'),
  routeByPath('/reminders'),
];

/** True when `routePath` should be highlighted for the current pathname. */
export function isRouteActive(pathname: string, routePath: string): boolean {
  if (routePath === '/') return pathname === '/';
  return pathname === routePath || pathname.startsWith(`${routePath}/`);
}

export interface RouteMeta {
  title: string;
  description?: string;
}

/** Header / document title metadata for every route, including nested ones. */
export function getRouteMeta(pathname: string): RouteMeta {
  if (pathname.startsWith('/medicines/')) {
    return {
      title: 'Medicine details',
      description: 'Structured information for one recognised medicine.',
    };
  }
  if (pathname === '/design-system') {
    return { title: 'Design system', description: 'Tokens and component showcase.' };
  }
  const route = appRoutes.find((candidate) => isRouteActive(pathname, candidate.path));
  if (route) return { title: route.label, description: route.description };
  return { title: 'Page not found' };
}
