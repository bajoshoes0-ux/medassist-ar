# MedAssist AR — Architecture (PROMPT 01–07)

This document describes only what is implemented in PROMPT 01–07. AR,
reminders and settings behaviour are placeholders for later prompts.

## Stack

- React + Vite + TypeScript (strict mode)
- Tailwind CSS (Vite plugin)
- React Router (browser router, nested routes under an app shell)
- ZXing (`@zxing/browser` + `@zxing/library`) for camera barcode
  decoding, imported only by the lazy scanner route so the main/dashboard
  bundles do not carry it
- Tesseract.js for OCR, dynamically imported only on the first OCR run
  inside the lazy OCR panel chunk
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
  data/demo/    Demonstration data only (demo catalog, dashboard scans + stats)
  hooks/        Reusable React hooks (useOnlineStatus)
  services/     MedicineService abstraction + typed env access
  types/        Domain types (Medicine, VerificationStatus, RecognitionResult)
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
Skeleton + spinner status. `/medicines` is the searchable catalog and
`/medicines/:id` shows one record's structured detail; unknown ids get a
clear unknown-product state with catalog/scan actions, and no
information is invented for them.
The not-found page renders inside the layout with a link back to the
dashboard.

## Dashboard & demonstration data (PROMPT 04)

The dashboard (`src/features/dashboard/DashboardPage.tsx`) composes the
design system into: welcome + scanner hero card (inline SVG
illustration, `ScannerIllustration.tsx`), quick actions (Scanner, My
Medicines, AR Guide, Reminders), recent scans, safety information
(verify the physical packaging; consult a qualified healthcare
professional or pharmacist when uncertain) and activity statistics.

Dashboard example content comes from `src/data/demo/demoData.ts`,
headed "DEMO DATA ONLY — replace with API/service data". Since PROMPT 05
its scans and reminders reference the catalog records in
`src/data/demo/demoMedicines.ts` by id — one definition per demo
medicine — and statistics are derived by selectors
(`getDemoRecentScans`, `getDemoStats`, `getDemoScanByMedicineId`) from
the scans, the catalog `saved` flags and the reminders, so numbers
always agree with the lists (8 scans, 3 saved, 2 active reminders).
Demo data contains no dosage or usage instructions and must never be
mistaken for real user data.

## Medicine catalog & data model (PROMPT 05)

`src/types/medicine.ts` defines `Medicine` (id, brandName, genericName,
manufacturer, activeIngredients, form, optional strength/barcode/
description, warnings, storageInstructions, sourceName, optional
sourceUrl/lastVerifiedAt, `verificationStatus: "verified" | "demo" |
"unverified"`, optional saved flag). Safety invariants: warnings and
storage instructions are presented as fact only for `verified` records —
demo/unverified records show "not verified for this record — check
packaging / ask a pharmacist"; absent optional fields show
"Not available" and are never inferred.

The demo dataset (`src/data/demo/demoMedicines.ts`) holds 10 fictitious
records (Tablet, Capsule, Syrup, Cream, Drops, Gel) with invented brand
names/manufacturers, `verificationStatus: "demo"`, empty
warnings/storage, and demo EAN-13 barcodes (GS1 restricted-circulation
prefix 200, valid check digits) on 8 of 10 records for later scanner
lookup — example: `2001000000012` (ParaNova).

UI depends on the `MedicineService` interface
(`src/services/medicineService.ts`): `listMedicines`, `searchMedicines`
(query + form), `getMedicineById`, `getMedicineByBarcode`, `listForms`,
all async. `DemoMedicineService` serves the demo dataset with an
injectable simulated delay (120 ms default, 0 in tests) and is
replaceable by an API/Supabase implementation without page changes.
Search is the pure `filterMedicines` function: case-insensitive, trimmed,
partial matching over brand, generic and active ingredients, combined
with an exact form filter; an empty query returns everything.

The catalog page shows a demonstration-data notice, `SearchInput`, a
form `Dropdown` ("All forms" + distinct forms), an aria-live results
count, skeleton loading cards, an empty state with a clear action, and
an error alert with retry. Cards and the detail page always show Demo
labelling and the verification-status badge.

## Design system (PROMPT 02)

Tokens live in `src/styles/index.css` (`@theme`) with a TypeScript mirror
in `src/styles/tokens.ts`; components consume token utilities only, never
raw hex values. Inter is bundled via `@fontsource-variable/inter`. See
[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) for the palette, measured WCAG
contrast ratios, typography, component inventory and usage rules.

## Barcode scanner (PROMPT 06)

`src/features/scanner/` holds the whole feature:

- `scannerFormats.ts` — enabled formats (EAN-13, EAN-8, UPC-A, UPC-E,
  Code 128, QR Code) passed to ZXing via the `POSSIBLE_FORMATS` decode
  hint plus `TRY_HARDER`, and display labels. Honest UPC note: ZXing's
  EAN-13 reader runs before its UPC-A reader and UPC-A is an EAN-13 with
  a leading zero, so a UPC-A code may be reported as EAN-13 with a
  13-digit value; UPC-E reports as its own format. Values are shown
  exactly as decoded and never reclassified as verified.
- `useBarcodeScanner.ts` — the state machine hook
  (`idle → requesting → scanning → result`, plus `stopped`, `denied`,
  `no-camera`, `insecure`, `error`). It prefers the rear camera
  (`facingMode: { ideal: 'environment' }`), enumerates cameras only
  after permission (`listVideoInputDevices`), and restarts cleanly on
  camera switch. The reader factory and the secure-context check are
  injectable, so tests mock `@zxing/browser` — no physical camera.
- `barcode.ts` — pure manual-entry validation/normalisation (spaces and
  hyphens ignored, same rule as the catalog lookup).
- `ScannerResultPanel.tsx` — lookup via
  `MedicineService.getMedicineByBarcode` plus the safety confirmation:
  a barcode match alone does not prove identity, the details link is a
  disabled button until the user confirms the record matches their
  packaging, “This doesn't match” and unknown codes lead to
  verify-packaging / ask-a-pharmacist guidance, and demo records keep
  their Demo badges. Nothing uncertain is classified as verified.
- `ManualBarcodeEntry.tsx` / `ScannerPage.tsx` — presentational page:
  permission explanation before requesting, viewfinder overlay
  (corners + scan line, reduced-motion safe), aria-live status,
  labelled camera selector when several cameras exist, and manual entry
  that is always available.

Cleanup and robustness: the first decoded code wins (duplicate guard
ref; ZXing repeats codes across frames) and per-frame decode exceptions
are ignored while aiming. Stopping, accepting a result, switching
camera, resetting and unmounting (leaving the route) all stop the ZXing
controls **and** every media track and clear the video source; the
stream is also kept in a ref because the video element ref is already
null during unmount cleanup, and a generation counter shuts down any
start that resolves after stop/unmount. Camera errors are distinct
states: permission denied (`NotAllowedError`), no camera
(`NotFoundError`/`OverconstrainedError`), busy camera
(`NotReadableError`), generic failure, and insecure context (not HTTPS
or localhost / no `mediaDevices`) — each with retry where sensible and
the manual-entry fallback. Decoding is local in the browser; this
implementation uploads no camera frames.

## OCR packaging recognition (PROMPT 07)

The Scanner page has Barcode | OCR text mode tabs (design-system `Tabs`,
now controlled + only the active panel mounts), deep-linkable via
`/scanner?mode=ocr` (barcode is the default). `OcrPanel` is
`React.lazy` inside the scanner route and `tesseract.js` is a dynamic
import inside `ocrService`, so neither lands in the main, dashboard,
catalog or barcode chunks (verified in the build output: separate
`OcrPanel-*.js` and Tesseract chunks).

`src/features/scanner/ocr/`:

- `ocrTypes.ts` — languages (`eng`/`fra`/`ara`, default eng+fra),
  `OcrCandidates`, and the typed `OcrSubmission`
  `{originalText, correctedText, candidates, languages}` that PROMPT 08
  matching will consume.
- `ocrCandidates.ts` — pure, transparent heuristics: product name
  (first plausible line, trailing strength stripped), manufacturer
  (explicit label or company-hint line), active ingredients (only from
  an explicit EN/FR/AR label), strength (number+unit pattern, reported
  as text found, never a dosage instruction), other visible text.
  Only text actually present is proposed; missing fields stay empty.
- `ocrImage.ts` — file validation (PNG/JPEG/WebP/BMP/GIF, 10 MB cap,
  distinct unsupported/oversize/empty states), pure sizing
  (`computeOcrTargetSize`: cap 2000px, upscale small images ≤2×), and
  local canvas preprocessing (grayscale + contrast stretch, bounded
  pixel work, original preview kept) with approximate
  brightness/contrast hints — explicitly not blur detection. Decode
  failure is a distinct error.
- `ocrService.ts` — one lazily created Tesseract worker, reused for the
  session and reinitialized on language change, terminated on
  cancel/mode-leave/unmount; concurrent recognitions are rejected;
  logger progress (status + %) is forwarded; empty text is a normal
  result. With Tesseract.js defaults the worker script, WASM core and
  language data load from the jsDelivr CDN on first use (first OCR
  needs network, then cached); the image itself is processed locally
  in the worker and never uploaded.
- `OcrPanel.tsx` — capture (`accept="image/*" capture="environment"`)
  and upload inputs plus drag-drop, preview with object-URL revocation
  on replace/remove/unmount, language selection, preprocessing toggle,
  progress bar (aria-live) with cancel, retry after failure/empty,
  raw-verbatim + editable corrected text (counts, copy, re-extract),
  editable unverified candidate fields, and submit-for-matching:
  catalog search by corrected product name via `MedicineService`,
  provisional matches behind the same packaging-comparison
  confirmation gate as barcodes. The demo catalog is stated to be
  non-authoritative; OCR is extraction, not verification, and nothing
  diagnoses, prescribes or infers dosage/warnings/ingredients.

Tests mock Tesseract (no network): service text/progress/failure/
empty/reuse/concurrent/cancel, EN+FR candidate heuristics, sizing,
file validation, and the full upload → preview → run → edit → submit
provisional-match UI flow including language selection and deep link.
