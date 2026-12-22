# MedAssist AR

MedAssist AR is a mobile-first healthcare information application that allows
users to scan medicine packaging using their smartphone camera, recognize
product information using barcode scanning and OCR, and display structured
medication information through an augmented visual interface.

> **Educational prototype only.** MedAssist AR must never diagnose users,
> prescribe medication, or invent dosage recommendations. Always follow your
> doctor or pharmacist and the official medicine leaflet.

## Status

PROMPT 04 — dashboard, on the PROMPT 03 responsive layout/navigation and
the PROMPT 02 design system (light teal palette, Inter typography, 15
reusable accessible components). The dashboard (`/`) has a welcome
section, a scanner hero card, quick actions, recent scans, safety
information and activity statistics. Recent scans and statistics use
clearly labelled **demonstration data** from `src/data/demo/demoData.ts`
(fictional examples, separated from production data; real user data is
not connected yet), and each demo scan opens its demo detail page at
`/medicines/:id`. Desktop gets a left sidebar + top header; mobile and
tablet get a compact header and a bottom navigation bar with a raised
central Scanner action (Settings lives in the guest profile menu).
Scanner, OCR, AR, medicines, reminders and settings features arrive in
later prompts and are clearly marked as placeholders.

Routes to try: `/`, `/scanner`, `/medicines`,
`/medicines/demo-paracetamol-tablets`, `/ar`, `/reminders`, `/settings`,
and `/design-system` for the live component showcase (palette,
typography and every component in its states).

## Tech stack

- React, Vite, TypeScript (strict)
- Tailwind CSS
- React Router
- Lucide React
- ESLint, Prettier
- Vitest, React Testing Library

## Getting started

Requirements: Node.js 20+ (developed on Node 24) and npm.

```bash
git clone https://github.com/bajoshoes0-ux/medassist-ar.git
cd medassist-ar
npm install
npm run dev
```

Then open the URL printed by Vite (default: http://localhost:5173).

## Scripts

| Command                | Description                               |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Start the Vite development server         |
| `npm run build`        | Typecheck (`tsc -b`) and production build |
| `npm run preview`      | Preview the production build locally      |
| `npm run lint`         | Run ESLint                                |
| `npm run test`         | Run Vitest once                           |
| `npm run test:watch`   | Run Vitest in watch mode                  |
| `npm run format`       | Format with Prettier                      |
| `npm run format:check` | Check formatting with Prettier            |

## Environment variables

Copy `.env.example` to `.env.local` and adjust as needed:

```bash
cp .env.example .env.local
```

Only `VITE_*` variables are exposed to the browser and they are public —
never put secrets, API keys or tokens in them.

## Project structure

```text
medassist-ar/
├── public/
│   ├── images/
│   └── icons/
├── src/
│   ├── app/            # App, router, route metadata
│   ├── assets/
│   ├── components/
│   │   ├── ui/         # Reusable primitives
│   │   ├── layout/     # Application shell
│   │   └── shared/     # Cross-feature components
│   ├── features/
│   │   ├── dashboard/
│   │   ├── scanner/
│   │   ├── medicines/
│   │   ├── ar/
│   │   ├── reminders/
│   │   └── settings/
│   ├── hooks/
│   ├── services/       # Typed env/config access
│   ├── types/          # Domain types
│   ├── utils/
│   ├── styles/         # Global CSS + Tailwind theme
│   └── main.tsx
├── docs/
│   ├── ARCHITECTURE.md
│   └── DESIGN_SYSTEM.md
├── .env.example
├── index.html
└── package.json
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture notes and
[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) for design tokens, measured
contrast ratios and component usage.
