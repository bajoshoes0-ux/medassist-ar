# MedAssist AR — Architecture (PROMPT 01–02)

This document describes only what is implemented in PROMPT 01–02. Scanner, OCR,
AR, reminders and settings behaviour are placeholders for later prompts.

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
  app/          Entry composition: App, router, route metadata
  assets/       Bundled static assets (empty for now)
  components/
    ui/         Design-system components (Button, Input, Modal, Tabs, …)
    design-system/  Live showcase page at /design-system (kept route)
    layout/     Application shell (header, desktop + mobile navigation)
    shared/     Cross-feature components (Disclaimer, PlaceholderPage, NotFound)
  features/     One folder per product area, each owning its page
    dashboard/  scanner/  medicines/  ar/  reminders/  settings/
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
  OCR, AR or medical data is presented as working.
- **Safety first** — the educational disclaimer (no diagnosis, no
  prescription, no invented dosage) is visible in the shell content and
  documented in the README.
- **No secrets in the frontend** — only `VITE_*` variables are read, via
  `src/services/env.ts`; they are public by design. See `.env.example`.

## Routing

| Path             | Page                   |
| ---------------- | ---------------------- |
| `/`              | Dashboard              |
| `/scanner`       | Scanner                |
| `/medicines`     | Medicines              |
| `/ar`            | AR View                |
| `/reminders`     | Reminders              |
| `/settings`      | Settings               |
| `/design-system` | Design system showcase |
| `*`              | Not found              |

Route metadata (label, description, icon) is centralised in
`src/app/routes.ts` and drives both navigation bars and the dashboard
module cards.

## Design system (PROMPT 02)

Tokens live in `src/styles/index.css` (`@theme`) with a TypeScript mirror
in `src/styles/tokens.ts`; components consume token utilities only, never
raw hex values. Inter is bundled via `@fontsource-variable/inter`. See
[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for the palette, measured WCAG
contrast ratios, typography, component inventory and usage rules.
