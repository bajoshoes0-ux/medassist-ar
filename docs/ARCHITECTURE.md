# MedAssist AR — Architecture (PROMPT 01–14)

This document describes what is implemented across PROMPT 01–13 (the
complete roadmap). Deployment preparation is in
[DEPLOYMENT.md](DEPLOYMENT.md); final QA evidence and honest untested
areas are in [QA_REPORT.md](QA_REPORT.md).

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
- `ScannerResultPanel.tsx` — identification via
  `MedicineIdentificationService` (PROMPT 08, below) plus the safety
  confirmation: a barcode alone is an uncertain result and does not
  prove identity, the details link is a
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
  `{originalText, correctedText, candidates, languages}` that the
  PROMPT 08 matching engine consumes.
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
  the PROMPT 08 identification engine over original OCR text plus
  corrected candidates, results behind the same packaging-comparison
  confirmation gate as barcodes. The demo catalog is stated to be
  non-authoritative; OCR is extraction, not verification, and nothing
  diagnoses, prescribes or infers dosage/warnings/ingredients.

Tests mock Tesseract (no network): service text/progress/failure/
empty/reuse/concurrent/cancel, EN+FR candidate heuristics, sizing,
file validation, and the full upload → preview → run → edit → submit
identification UI flow including language selection and deep link.

## Medicine identification & matching engine (PROMPT 08)

`src/services/matching/` is pure and React-independent;
`src/features/identification/MatchingResults.tsx` renders its result.
UI depends on the `MedicineIdentificationService` interface
(`identify(input): Promise<MedicineMatchResult>`), implemented by
`CatalogMedicineIdentificationService` over `MedicineService`, so a
future external identification API can replace it without page
changes.

- Input: `{barcode?, ocrText?, correctedProductName?,
manufacturerCandidate?, activeIngredientCandidate?,
strengthCandidate?}`. Raw OCR text is preserved verbatim in the
  result (`originalOcrText`); the result also echoes the input and its
  normalized form.
- Normalization (`normalize.ts`): lowercase, trim/collapse spacing,
  punctuation → spaces, French accents/diacritics folded (œ→oe,
  æ→ae), Arabic letters preserved (vowel marks/tatweel removed, no
  transliteration), barcode separators ignored, strength compared
  space-insensitively ("500 mg" = "500mg").
- Comparison thresholds: exact normalized equality is a strong
  signal; partial = one value contains the other (≥3 chars) or token
  overlap covers ≥ half of the shorter side. OCR phrases must appear
  as whole words in the OCR text. Each signal group (barcode, brand,
  manufacturer, ingredient/generic, strength) counts once, so OCR
  text plus corrected fields cannot double-count the same fact.
  Candidates need an internal ranking score ≥ 15 to be listed; a
  corroborated winner needs a ≥ 30 lead over the runner-up. The
  score only ranks — it is never shown.
- Status rules: `matched` = single candidate with corroboration
  (exact barcode + brand/manufacturer/ingredient agreement, exact
  brand + manufacturer/generic/ingredient/strength agreement, or
  ingredient + manufacturer + strength) and a clear margin;
  `uncertain` = single plausible candidate without corroboration
  (barcode alone, brand alone, single OCR word, weak partial) or
  conflicting signals (barcode → A, name/manufacturer → B; both are
  listed, neither picked); `multiple_matches` = several plausible
  candidates without a clear corroborated winner (shared
  generic/ingredient/manufacturer, similar brands); `not_found` =
  nothing above threshold or no usable signal (empty input).
- No confidence: `MedicineMatchResult.confidence` exists in the type
  for a future calibrated source but is deliberately omitted by this
  engine — inventing a percentage would mislead. Plain reasons
  ("Barcode matches exactly", "Manufacturer differs: OCR/corrected X
  vs catalog Y", "Only one OCR word matched — insufficient") and
  field-by-field differences (brand, generic, manufacturer, form,
  strength, ingredients, barcode, verification status) explain every
  candidate instead.
- Safety: matching is not medical verification, the demo catalog is
  not authoritative, barcode presence is not proof of identity, and
  a single OCR word never confirms. `MatchingResults` shows an honest
  status banner, candidate cards with reasons + Demo/verification
  badges, a differences comparison table, manual radio selection
  (nothing pre-selected when several candidates), the original OCR
  text in a collapsible, corrected inputs, and the PROMPT 06
  packaging-confirmation gate before "View details" for every status.
  "None of these" / "This doesn't match" leads to verify-packaging /
  browse-catalog / ask-a-pharmacist guidance.
- Wiring: OCR submit replaces the PROMPT 07 provisional catalog
  search with the engine (original text + corrected candidates);
  camera and manual barcode both identify by barcode alone, which is
  `uncertain` by design, preserving the PROMPT 06 safety gate.

## Medicine information & safety details (PROMPT 09)

`/medicines/:id` (`MedicineDetailPage`) is rebuilt as an accessible,
source-transparent record view over the same `MedicineService` loading,
unknown-id and back-navigation behaviour. Reusable components in
`src/features/medicines/`, all driven by `Medicine` props:

- `VerificationBadge` (icon + text, optional plain-language meaning from
  `verificationStatus.ts`) — colour is never the sole indicator;
  “verified” is explained as checked against the named source, never as
  safe or right for a person; “demo” as fictitious/non-authoritative;
  “unverified” as uncertain.
- `MedicineInfoCard` / `ActiveIngredientsCard` — key facts and
  ingredients exactly as recorded; missing strength/ingredients/
  barcode show “Not available in this record” and are never inferred;
  strength is labelled packaging strength, not an instruction.
- `WarningBanner` (warnings/storage) — items render only for
  `verificationStatus === "verified"` with a non-empty list, attributed
  to `sourceName` and the formatted last-verified date. Verified-but-
  empty and demo/unverified records show explicit uncertainty (“does
  not mean the medicine has no warnings / storage requirements — check
  the packaging leaflet and ask a pharmacist or healthcare
  professional”); unverified item text in data is never displayed, and
  no warning is created absent from the source.
- `SourceLabel` — source name, http(s)-only source link or honest
  absence, status + meaning, formatted `lastVerifiedAt` or “Not
  verified / no verification date”.
- `ExpandableSection` — real button in the heading, `aria-expanded` /
  `aria-controls`, keyboard operable; used only for secondary detail
  (how to read the page, record metadata incl. demo scan). Safety
  guidance and uncertainty banners are always visible, never collapsed.

Layout: single column on mobile, two-column card grid on desktop
(`lg:grid-cols-2`), sane heading order (one `h1`, section `h2`s),
icons paired with text. Actions: back to catalog, scan another
medicine, and “View in AR” → `/ar?medicine=<id>`, which the PROMPT 10
AR page reads to preselect that record. General safety guidance states the app does not
diagnose, prescribe, recommend dosage or advise starting/stopping, and
cannot say whether a medicine is safe for a person; symptoms after
taking a medicine are referred to professionals without any causation
claim. Tests use verified/demo/unverified/missing-field/unknown/
loading fixtures (`MedicineDetailPage.test.tsx`).

## Interactive medicine AR experience (PROMPT 10)

`/ar` (`src/features/ar/ArPage.tsx`, lazy route) replaces the AR
placeholder with camera-based **2D overlays**. It is not VR and not
spatial AR: no detection, tracking or lock-on, and the camera does not
identify packaging in this view (that is the Scanner's job). The
selected catalog record is the only source of overlay information, and
an honesty label on the page says so.

Layers in `src/features/ar/`:

- `arCapability.ts` — detection only, never starts anything: camera
  (`getUserMedia` + secure context, with distinct
  available/insecure/no-media-devices reasons), WebXR presence plus an
  async `isSessionSupported('immersive-ar')` probe (null = unknown,
  never rejects), and platform hints (Android Scene Viewer, iOS AR
  Quick Look, registered `<model-viewer>`). Environment is injectable
  for mocked-navigator tests. `medicineModelUrl()` accepts only
  http(s) model URLs; demo records have none.
- `overlayRenderer.ts` — the renderer/overlay interface
  (`ArOverlayRenderer.availability(capabilities, medicine)`), the
  current `Overlay2DRenderer`, and documented extension points
  (Three.js/GLB scene, `<model-viewer>`, Scene Viewer, Quick Look,
  WebXR immersive-ar). No heavy dependency is installed. A future
  renderer may only be offered when the device supports it AND the
  record carries `medicine.modelUrl` (new optional field on `Medicine`,
  absent on every demo record); otherwise availability reports
  “3D model not available for this record” and the UI shows that in a
  small expandable capability panel. `buildOverlayMarkers(medicine)`
  derives the four marker cards (Ingredients, Warnings, Storage,
  Details/Source) exclusively from the record, reusing the PROMPT 09
  verified-only warnings/storage rules and honest-absence wording.
- `useArCamera.ts` — stream ownership only (no decoding, no per-frame
  JS): idle → requesting → active, with distinct denied / no-camera /
  insecure / busy / error states. Rear camera preferred
  (`facingMode: {ideal: 'environment'}`, no audio). Tracks stop and the
  video source clears on stop/Close AR, on unmount (leaving the route)
  and on `visibilitychange` to hidden; a generation counter shuts down
  a stream that resolves after stop/unmount. `getUserMedia` and the
  support check are injectable for tests.
- `Overlay2D.tsx` — the stage: live `<video>` backdrop or the neutral
  illustrated preview stage labelled “Camera off — preview mode” (the
  non-AR fallback; markers/cards identical and interactive), a dashed
  scanning frame (visual guide only), product label (brand + generic +
  `VerificationBadge` + demo badge), and soft-teal ≥44px markers
  anchored to the stage edges. One translucent, backdrop-blurred card
  at a time (bottom sheet on mobile, safe-area aware,
  portrait/landscape), `aria-expanded`/`aria-pressed`, focus moves to
  the card close button and returns to the marker on close/Escape.
  Subtle marker/card animations use `motion-safe:` variants and the
  global reduced-motion rules.
- `ArPage.tsx` — selection via `MedicineService.listMedicines()`
  (search + record buttons with demo badges, `?medicine=<id>`
  preselection synced back to the URL on change, honest no-selection
  and unknown-id states with browse/scan actions), permission
  explanation before “Activate camera”, Close AR (stops stream,
  returns focus to the selector, offers reopen preview / return to
  details), expandable details panel (key facts + `SourceLabel` +
  “Return to medicine details” → `/medicines/:id`), capability panel,
  and the educational disclaimer.

Performance: the AR route chunk contains no Tesseract/ZXing (verified
against the production build); rendering is the video element plus CSS
transforms/opacity — no per-frame JavaScript. Safety: overlays never
annotate the camera image, never invent warnings/ingredients, and give
no dosage, diagnosis, start/stop or “safe for you” claims; demo
records remain fictitious with uncertainty visible. Tests mock
mediaDevices/navigator (`ArPage.test.tsx`, `useArCamera.test.tsx`,
`arCapability.test.ts`): selection + query preselect, marker
open/close with record-only cards, demo uncertainty, details/return
link, Close AR stopping mocked tracks, denied/no-camera/insecure/busy
fallback interactivity, capability detection, no-selection and
unknown-query states. Real phone camera behaviour needs HTTPS (or
localhost) and is verified manually per the README phone steps.

## Voice guidance, i18n & accessibility (PROMPT 11)

Voice (`src/features/voice/`):

- `speech.ts` — Web Speech API primitives: `SpeechState`
  (idle/speaking/paused/unavailable/error), injectable
  `SpeechSynthesisLike`/`SpeechUtteranceLike` seams for mocked tests,
  `voicesForLanguage`/`pickVoice` (exact region first, then primary
  subtag; null = device default voice with `lang` still set), and
  `chunkText` (sentence-sized chunks so long utterances are not cut
  off by browsers; words are preserved).
- `useSpeech.ts` — state machine over `speechSynthesis`: speak cancels
  previous speech, queues chunks, pause/resume/stop, voices refresh on
  `voiceschanged`, intentional cancel/interrupt errors are swallowed,
  real errors surface as `error`, and unmount cancels speech.
  `VoiceControls` additionally stops on route change.
- `spokenText.ts` — pure, safety-tested script builder. Only displayed
  record fields are read, unchanged; labels/framing follow the
  selected language, record values are never translated. Warnings/
  storage items are read only for verified records (mirroring
  `WarningBanner`); otherwise the displayed uncertainty wording is
  read, with the demonstration disclaimer for demo records. No dosage,
  diagnosis, prescription, start/stop or safe-for-a-person content is
  ever added; packaging strength carries the same "not an instruction"
  note as the page.
- `VoiceControls.tsx` — play actions ("Read medicine information
  aloud" / "Read warnings aloud" on detail and AR pages),
  pause/resume/stop with correct disabled states, ≥44px labelled
  controls, `aria-live` status, language selector synced with the app
  language, voice selector when multiple voices match, honest
  unavailable / no-voice-for-language messages (text stays readable).

i18n + RTL (`src/i18n/`):

- `translations.ts` — typed dictionary (EN/FR/AR, Modern Standard
  Arabic); FR/AR are `Record<TranslationKey, string>` so missing keys
  fail typecheck. Coverage: navigation, page titles, dashboard
  headings/CTAs, scanner tabs, catalog search/filter, detail headings
  - safety guidance, voice controls, short safety disclaimer,
    Settings. Deeper guidance copy and record data remain English —
    stated in Settings and the README (record data is never altered).
- `LanguageContext.tsx` — `LanguageProvider` (mounted in `App`)
  persists language + text size to `localStorage` and mirrors them to
  `<html lang/dir>` (ar = rtl) and `<html data-text-size>` (large =
  112.5% root font size, scaling rem type/targets). Components read
  `useLanguage().t`; a default English context keeps isolated
  component tests working without a provider.
- RTL: layout uses CSS logical properties (`ps/pe/ms/me/start/end`,
  `text-start`, `border-e`) across shell, inputs, lists, profile/
  notification popovers and AR markers/bottom sheet; directional
  arrows flip with `rtl:-scale-x-100`. Arabic font falls back to
  Noto Sans Arabic / Tahoma after Inter.

Accessibility: existing skip link (now translated), labelled nav
landmarks, `aria-current`, visible `:focus-visible` ring, ≥44px
targets, `aria-live` feedback (voice status, catalog result count,
scanner status), and global `prefers-reduced-motion` rules are kept;
contrast tokens from PROMPT 02 are unchanged (primary-dark buttons
5.01:1, secondary-strong text on surface). Tests mock
`speechSynthesis` (`mockSpeech.ts`, test-only): state machine,
chunking, voice picking, control disabled states, unavailable/no-voice
notes, spoken-builder safety (demo uncertainty, verified verbatim,
unverified text never read), language switch lang/dir/strings,
persistence, Arabic RTL dashboard render, Settings language/text-size.
Browser voice availability varies; Arabic voices depend on the device.

## Supabase integration & user features (PROMPT 12)

Two labelled modes, chosen by env (`src/lib/supabaseClient.ts`):
Supabase configured (`VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`,
validated, placeholders rejected, lazy singleton, never crashes when
absent) vs local/demo mode. Only the public anon key is used in the
browser; the service-role key must never appear in frontend code or the
repo — Row Level Security is the enforcement layer.

- Schema: `supabase/migrations/0001_initial_schema.sql` (+ setup in
  `supabase/README.md`). Public `medicines` reference table (mirrors the
  `Medicine` model, unique barcode, verification-status check, public
  SELECT only, no client write policies); private `profiles`
  (auto-created by `handle_new_user` trigger), `scan_history` (minimal
  metadata — no raw OCR/images/prescriptions), `reminders` (user-entered,
  deliberately no dosage column), `favorite_medicines` (exactly one of
  `medicine_id` FK / `demo_medicine_key`, generated `medicine_key` +
  unique `(user_id, medicine_key)` so demo records never masquerade as
  real ones). RLS on every table: own-row CRUD with `WITH CHECK` for
  private tables; `updated_at` triggers.
- Auth: `AuthProvider` (injectable client for tests) wraps supabase-js
  session persistence + `onAuthStateChange`; `/login`, `/register`,
  `/forgot-password`, `/reset-password` (recovery redirect handled by
  `detectSessionInUrl` + `updateUser`); validation + friendly,
  non-leaking errors; email-confirmation note. In local mode auth pages
  show the honest setup notice. `ProtectedRoute` redirects personal
  routes (`/reminders`, `/favorites`, `/history`) to `/login` only when
  configured. Profile menu shows guest vs account email + sign-out.
- Personal data: one `UserDataService` interface
  (`src/services/userData/`) with Supabase (user-scoped queries, RLS
  behind them) and localStorage implementations sharing validation and
  length caps that mirror the SQL CHECKs. `UserDataProvider` picks
  Supabase only when configured AND signed in, caches favorites for
  catalog/detail save buttons. Scan history records a minimal event when
  the packaging-confirmation gate is checked in `MatchingResults`
  (once per candidate, failure never blocks the gate). Dashboard shows
  demonstration stats and personal stats separately, each labelled
  (Demonstration / Private / Local). Reminders are in-app only — no
  browser notifications are scheduled, stated on the page.
- i18n: auth/favorites/history/reminders/data-mode core strings in
  EN/FR/AR; deeper guidance remains English per PROMPT 11 coverage.
- Honest limit: no live Supabase project was available, so Auth/RLS are
  verified by mocked-client tests (auth calls, query shapes), static
  SQL assertions and review — not against a real project.

## Final QA, optimization & deployment preparation (PROMPT 13)

- QA: full functional audit via the test suite (242 tests) plus a
  headless-Chromium walk of all 18 routes and a 360/390/768/1280
  responsive matrix over the six key pages (no horizontal overflow,
  no console errors). Findings, fixes and the tested-vs-untested
  matrix live in [QA_REPORT.md](QA_REPORT.md).
- Lazy-loading fixes: Supabase config detection split into
  `src/lib/supabaseConfig.ts` (no supabase-js import) so
  `AuthContext` dynamic-imports `src/lib/supabaseClient.ts` only when
  credentials are configured (initial JS 632 kB → 413 kB). ZXing moved
  behind `src/features/scanner/zxingReader.ts`, dynamic-imported on
  the first "Start scanning" press; `useBarcodeScanner`'s reader
  factory may now be async and the reader supplies its own format
  labels (ScannerPage chunk 515 kB → 37 kB). Tesseract was already
  dynamic-imported on first OCR run; routes were already code-split
  with skeleton fallbacks.
- Security hardening: Supabase user-data errors are generic in the UI
  (no raw PostgREST/RLS detail), the medicine source link uses
  `rel="noopener noreferrer"` with http(s)-only rendering
  regression-tested, and the migration constrains `source_url` to
  http(s) and `model_url` to https.
- Test robustness: Testing Library `asyncUtilTimeout` raised to 5 s in
  `src/test/setup.ts` after a lazy-route assertion flaked at the 1 s
  default under parallel load; personal/auth routes gained direct
  heading tests.
- Deployment: `vercel.json` (Vite preset, `npm run build`, `dist`,
  SPA rewrite to `index.html`, security headers with
  `Permissions-Policy: camera=(self)`, immutable hashed-asset
  caching) plus [DEPLOYMENT.md](DEPLOYMENT.md) covering env vars,
  Supabase Auth redirect URLs and the HTTPS camera requirement.
  Nothing is auto-deployed.
- Honest limits unchanged: fictitious demo catalog, 2D AR overlay
  (3D is a gated extension point), reminders without notification
  delivery, and real-camera / live-Supabase / Arabic-OCR behaviour
  still to verify on device and a real project.

## External medicine data providers (PROMPT 14)

`src/services/providers/` — `MedicineDataProvider` adapters for RxNorm,
openFDA and DailyMed (US references, always `unverified`, grouped per
provider, never merged), a Moroccan AMMPS stub (`available: false`, no
public API — manual link only, no scraping), shared timeout/retry/cache
HTTP layer, and a lazy-loaded external search panel on `/medicines`.
Dosage/directions label sections are excluded entirely. Full research,
endpoints, limits, attribution and safety rules:
[EXTERNAL_PROVIDERS.md](EXTERNAL_PROVIDERS.md).
