# MedAssist AR — Architecture (PROMPT 01–04)

This document describes only what is implemented in PROMPT 01–04. Scanner, OCR,
AR, medicines, reminders and settings behaviour are placeholders for later
prompts.

## Stack

- React + Vite + TypeScript (strict mode)
- Tailwind CSS (Vite plugin)
- React Router (browser router, nested routes under an app shell)
- Lucide React icons
- ESLint (flat config) + Prettier
- Vitest + React Testing Library (jsdom)

## Layout

```text
src/
  app/          Entry composition: App, router (lazy routes), nav config
  assets/       Bundled static assets (empty for now)
  components/
    ui/         Design-system components (Button, Input, Modal, Tabs, …)
    layout/     AppShell, Brand, header popovers, PageLoading, usePopover
    shared/     Cross-feature components (Disclaimer, PlaceholderPage, NotFound)
  features/     One folder per product area, each owning its page
    dashboard/  scanner/  medicines/ (+ detail)  ar/  reminders/  settings/
    design-system/  Live showcase page at /design-system (kept route)
  data/demo/    Demonstration data only (dashboard recent scans + stats)
  hooks/        Reusable React hooks (useOnlineStatus)
  services/     External-facing configuration (typed env access)
  types/        Domain types (Medicine, RecognitionResult)
  utils/        Pure helpers (cn)
  styles/       Global CSS and Tailwind theme tokens
  test/         Test setup
```

## Principles

- **Feature-based organisation** — a feature's page and future logic live
  together; shared building blocks are promoted to `components/`.
- **UI vs. logic separation** — pages compose components; configuration,
  types and helpers live outside components.
- **Honest placeholders** — unimplemented features say so. No fake scanner,
  OCR, AR, notifications, accounts or medical data is presented as working.
- **Safety first** — the educational disclaimer (no diagnosis, no
  prescription, no invented dosage) is visible in the shell content and
  documented in the README.
- **No secrets in the frontend** — only `VITE_*` variables are read, via
  `src/services/env.ts`; they are public by design. See `.env.example`.

## Application layout & navigation (PROMPT 03)

One nav config (`src/app/routes.ts`: `appRoutes`, `mobileNavRoutes`,
`isRouteActive`, `getRouteMeta`) drives the sidebar, the mobile bottom bar,
the header title, the document title and the dashboard module cards.
Navigation logic is never duplicated per surface.

Breakpoints are deliberate:

- **Desktop (≥ lg, 1024px)** — left sidebar (brand, six nav items with
  active highlighting, design-system link, guest profile + online status
  at the bottom), top header in the content column (current page title,
  notification bell, guest profile menu), responsive page container
  (`max-w-6xl`).
- **Mobile and tablet (< lg)** — compact header (brand, notification bell,
  guest profile menu) and a bottom navigation bar: Dashboard, My
  Medicines, a raised central **Scanner** action, AR Experience,
  Reminders. Tablets deliberately use the bottom bar: at 768px a 272px
  sidebar would cramp the content column, while the bottom bar keeps
  targets thumb-reachable. Settings is reached via the profile menu, so
  all six sections are reachable without cramming six labels into 360px.

Safe-area support: `viewport-fit=cover` in `index.html`,
`env(safe-area-inset-top)` padding on the header,
`env(safe-area-inset-bottom)` padding on the bottom bar, and generous
content bottom padding so the fixed bar never overlaps page content.

Header actions are real, with no dead links: the notification bell opens
an honest "No notifications yet" panel (no fake badge), and the guest
profile menu (no accounts yet, no invented identity) links to Settings
and the design system. Both popovers close on outside click, Escape
(returning focus) and route change.

Accessibility: skip-to-content link, labelled nav landmarks (`Primary` /
`Primary mobile`), `aria-current="page"` on the active item (including
nested `/medicines/:id`), focus-visible token ring, ≥44px touch targets,
route changes scroll to top and move focus to the main region, and the
document title updates per route.

## Routing

| Path             | Page                   |
| ---------------- | ---------------------- |
| `/`              | Dashboard              |
| `/scanner`       | Scanner                |
| `/medicines`     | My Medicines           |
| `/medicines/:id` | Medicine details       |
| `/ar`            | AR Experience          |
| `/reminders`     | Reminders              |
| `/settings`      | Settings               |
| `/design-system` | Design system showcase |
| `*`              | Not found              |

Route pages are code-split with `React.lazy`; while a chunk loads, the
shell and navigation stay visible and `PageLoading` shows a
Skeleton + spinner status. `/medicines/:id` shows the demonstration
record when the id matches the demo dataset (labelled as demonstration
data), and otherwise states honestly that no medicine data exists yet.
The not-found page renders inside the layout with a link back to the
dashboard.

## Dashboard & demonstration data (PROMPT 04)

The dashboard (`src/features/dashboard/DashboardPage.tsx`) composes the
design system into: welcome + scanner hero card (inline SVG
illustration, `ScannerIllustration.tsx`), quick actions (Scanner, My
Medicines, AR Guide, Reminders), recent scans, safety information
(verify the physical packaging; consult a qualified healthcare
professional or pharmacist when uncertain) and activity statistics.

All example content comes from one separated module,
`src/data/demo/demoData.ts`, headed "DEMO DATA ONLY — replace with
API/service data". Records carry `isDemo: true`, UI sections are
labelled "Demonstration data", and statistics are derived from the
demo dataset by selectors (`getDemoRecentScans`, `getDemoStats`,
`getDemoScanByMedicineId`) so numbers always agree with the lists.
Demo data contains no dosage or usage instructions and must never be
mistaken for real user data; production features will read from
services instead of this module.

## Design system (PROMPT 02)

Tokens live in `src/styles/index.css` (`@theme`) with a TypeScript mirror
in `src/styles/tokens.ts`; components consume token utilities only, never
raw hex values. Inter is bundled via `@fontsource-variable/inter`. See
[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for the palette, measured WCAG
contrast ratios, typography, component inventory and usage rules.
