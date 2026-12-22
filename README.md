# MedAssist AR

MedAssist AR is a mobile-first healthcare information application that allows
users to scan medicine packaging using their smartphone camera, recognize
product information using barcode scanning and OCR, and display structured
medication information through an augmented visual interface.

> **Educational prototype only.** MedAssist AR must never diagnose users,
> prescribe medication, or invent dosage recommendations. Always follow your
> doctor or pharmacist and the official medicine leaflet.

## Status

**French BDPM + immersive cards** — the French public medicines database
(BDPM/ANSM, Licence Ouverte) is indexed locally
(`public/data/bdpm-fr.json`, regenerate monthly with
`node scripts/build-bdpm-index.mjs`): scan a French CIP13 barcode
(3400…, e.g. Doliprane `3400935955838`) or search by name/substance in
French, confirm against your packaging, then grab and tilt immersive
information cards. French records describe products authorised in
France, not Moroccan registration; Morocco/AMMPS remains manual-check
only (no public API). **PROMPT 14 — external medicine data providers** (RxNorm, openFDA,
DailyMed US references, always unverified; Morocco/AMMPS manual-only stub
— no public API), on the final PROMPT 13 prototype. The app is fully
tested (263 automated tests), responsive-checked, security-audited and
packaged for deployment — see [docs/QA_REPORT.md](docs/QA_REPORT.md)
for exactly what was verified and what remains untested (real phone
camera, live Supabase/RLS, Arabic OCR quality, 3D AR), and
[docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) to deploy it. It is an
educational prototype with fictitious demo data, not a medical product.

Built in stages: PROMPT 12 — Supabase integration & user features (auth, favorites,
scan history, reminders; local/demo mode without credentials), on the
PROMPT 11 voice guidance & accessibility (EN/FR/AR + RTL), the
PROMPT 10 interactive medicine AR experience, the
PROMPT 09 verified medicine information & safety details, the PROMPT 08 medicine identification & matching engine, the PROMPT 07
OCR medicine packaging recognition, the PROMPT 06
smartphone camera & barcode scanner, the PROMPT 05
medicine catalog, the PROMPT 04 dashboard,
the PROMPT 03 responsive layout/navigation and the PROMPT 02 design
system (light teal palette, Inter typography, 15 reusable accessible
components). The dashboard (`/`) has a welcome section, a scanner hero
card, quick actions, recent scans, safety information and activity
statistics. My Medicines (`/medicines`) is now a searchable catalog:
search by brand name, generic name or active ingredient (case-insensitive,
partial), filter by form, and open any record at `/medicines/:id` for
structured detail with source attribution and verification status.

All medicine records are currently **fictitious demonstration data**
(`src/data/demo/demoMedicines.ts`): invented brand names and
manufacturers, every record marked “Demo”, no warnings or storage
instructions (the detail page states honestly that they are not verified
for the record), and no dosage or usage instructions. Dashboard recent
scans reference the same catalog records, so detail links always resolve.
Data reaches the UI through a `MedicineService` abstraction
(`src/services/medicineService.ts`) that a real API/Supabase service can
replace later. Desktop gets a left sidebar + top header; mobile and
tablet get a compact header and a bottom navigation bar with a raised
central Scanner action (Settings lives in the guest profile menu).
Settings (`/settings`) now offers language (English / Français /
العربية with right-to-left layout), text size and accessibility
information. Reminders, Favorites and Scan history are real personal
features (private account data with Supabase configured, clearly
labelled local data otherwise — see below).

## Features

- **Dashboard** (`/`): welcome, scanner hero, quick actions, labelled
  demonstration recent scans/statistics, safety information.
- **Medicine catalog** (`/medicines`, `/medicines/:id`): search by
  brand/generic/ingredient, filter by form, structured detail with
  source attribution and verification status (warnings/storage only
  when verified — never invented).
- **Barcode scanner** (`/scanner`): camera scanning (EAN-13/8, UPC-A/E,
  Code 128, QR) with manual entry always available; every result goes
  through a safety confirmation against the physical packaging.
- **OCR** (`/scanner?mode=ocr`): photograph or upload packaging text
  (English/French, Arabic opt-in), raw text preserved and editable,
  extracted fields unverified.
- **Identification engine**: combines barcode/OCR/corrected fields into
  matched / uncertain / multiple / not-found with plain-language
  reasons — no fake confidence scores.
- **AR experience** (`/ar`): interactive 2D information markers over
  the camera view or a non-AR preview; honestly labelled (the camera
  does not identify packaging here; no 3D tracking yet).
- **Voice & languages**: speech guidance, English / Français /
  العربية with RTL layout, text-size setting.
- **Accounts & personal data**: Supabase auth + private favorites,
  scan history and reminders when configured; clearly labelled
  local/demo mode on-device otherwise.
- **External references** (`/medicines` panel): search US public
  references (RxNorm/openFDA/DailyMed) by name or ingredient, grouped per
  provider, labelled United States + Unverified, no dosage sections;
  Morocco/AMMPS is manual-check only (no public API). See
  [docs/EXTERNAL_PROVIDERS.md](docs/EXTERNAL_PROVIDERS.md). Try
  `ibuprofen`; for paracetamol use the US name `acetaminophen`.
- **Safety by design**: no diagnosis, no prescribing, no dosage
  anywhere; demo data always labelled fictitious.

## Barcode scanner (`/scanner`)

The scanner reads medicine-packaging barcodes with the smartphone camera
(ZXing, decoding locally in the browser — no camera frames are uploaded
in this implementation) and supports **EAN-13, EAN-8, UPC-A, UPC-E,
Code 128 and QR Code**. Note: ZXing's EAN-13 reader runs before its
UPC-A reader, so a UPC-A code (an EAN-13 with a leading zero) may be
reported as EAN-13 with a 13-digit value.

- **Secure context required:** browsers only allow camera access on
  **HTTPS or localhost**. On plain HTTP the page shows a clear
  secure-connection state instead of failing silently.
- Permission is explained before it is requested; the rear
  (environment) camera is preferred, and when several cameras exist a
  labelled selector appears after permission so you can switch.
- **Manual entry is always available** (no camera, poor light, damaged
  label): type the digits under the barcode — spaces and hyphens are
  ignored.
- Barcode (camera or manual) goes through the identification engine
  (below): a barcode alone is an **uncertain** result, never a match.
  A match is **not** proof of identity: the result must be confirmed
  against the physical packaging (name, manufacturer, packaging details)
  before the details link unlocks, and “This doesn’t match” leads to
  verify-packaging / ask-a-pharmacist guidance. Unknown codes get an
  honest unknown-product state; no identity is guessed.

Example demo barcode for manual testing (ParaNova, fictitious):
`2001000000012` — a valid-format EAN-13 in the GS1 restricted-circulation
range. Type it into manual entry, or generate/display that EAN-13 on
another screen and scan it with the camera.

### Testing on a phone

1. Serve the app over HTTPS (or use a tunnel that provides HTTPS) —
   `npm run dev` on your computer is only a secure context on that same
   computer's `localhost`; a phone opening your computer's LAN IP over
   plain HTTP will **not** get camera access.
2. Open `/scanner` on the phone, read the permission note, tap
   **Start scanning** and allow the camera.
3. Point the rear camera at a real EAN-13 barcode (any product) — an
   unknown-product result is expected for real products, since the
   catalog is fictitious demo data — or display the demo EAN-13
   `2001000000012` on another screen and scan that to see the ParaNova
   demo match and its safety confirmation.
4. Also try manual entry with `2001000000012`, denying camera
   permission, and switching cameras if your phone offers several.

## OCR text recognition (`/scanner?mode=ocr`)

The Scanner page has **Barcode | OCR text** mode tabs (`/scanner`
defaults to barcode; `/scanner?mode=ocr` deep-links OCR). Photograph
the packaging with the rear camera, upload an image, or drag and drop
one (PNG/JPEG/WebP/BMP/GIF, max 10 MB), pick OCR languages, and run
OCR. The OCR panel and Tesseract.js are lazy-loaded only when OCR mode
is opened / first run — they are not in the main, dashboard or catalog
bundles.

- **Languages:** English (`eng`), French (`fra`) and Arabic (`ara`),
  combinable. Default is **eng+fra** (Moroccan packaging is commonly
  French, product names often English). Arabic OCR is often poor,
  especially on small or stylised text — check every word. More
  languages are slower.
- **Local processing, first-load network:** the image is processed
  locally in your browser (Tesseract in a Web Worker) and is **not
  uploaded**. With Tesseract.js defaults the worker script, WASM core
  and language data download from the jsDelivr CDN on the **first**
  OCR run, so that first run needs a network connection; they are
  cached afterwards.
- **Preprocessing:** optional (default on) local grayscale + contrast
  enhancement; small photos are upscaled, very large ones capped. The
  original preview is unchanged. Approximate brightness/contrast hints
  may suggest better lighting — they are not blur detection.
- **Unverified extraction:** raw OCR text is kept verbatim next to an
  editable corrected text. Candidate fields (product name,
  manufacturer, active ingredients, strength-as-text-found, other
  visible text) are transparent heuristics that only propose text
  actually read — empty means "Not detected", never guessed. Strength
  is text found on the packaging, **never a dosage instruction**.
  Check every field against the physical packaging.
- **Identification:** submitting the corrected info runs the matching
  engine (below) over the original OCR text plus the corrected
  candidate fields. Results stay behind the same
  packaging-comparison confirmation as the barcode flow. The catalog
  is fictitious demo data, **not** an authoritative record; OCR + a
  match do not prove identity.
- **Tips:** fill the frame with the packaging, keep it straight, well
  lit and in focus, avoid glare. If no text is read, retry with a
  better photo or type the text manually — manual typing always works.
  Progress is shown with a status + percentage and can be cancelled.

## Medicine identification & matching

Both scanner modes feed one React-independent engine
(`src/services/matching/`, behind the `MedicineIdentificationService`
interface so a future external API can replace the catalog
implementation). Inputs: barcode, original OCR text (preserved
verbatim), corrected product name, manufacturer, active ingredient
and strength candidates. Comparison normalizes case, spacing,
punctuation and French accents (Arabic is preserved as Arabic).

- **matched** — one candidate with corroboration (e.g. exact barcode
  plus name/manufacturer agreement, or exact brand plus
  manufacturer/generic agreement). Matched is still **not verified**:
  packaging confirmation is always required.
- **uncertain** — barcode alone, a single OCR word, weak/partial
  similarity, or conflicting signals (barcode says A, name says B —
  never silently resolved).
- **multiple_matches** — several plausible candidates (shared
  generic/ingredient/manufacturer, similar brands): select manually
  and compare the field-by-field differences table.
- **not_found** — nothing plausible, or no usable input.

Every candidate lists plain-language reasons and field-by-field
differences (brand, generic, manufacturer, form, strength,
ingredients, barcode, verification status). **No confidence or
probability is shown** — there is no calibrated data behind such a
number, so none is invented. “None of these” leads to
verify-packaging / browse-catalog / ask-a-pharmacist guidance.

Try it: manual barcode `2001000000012` → uncertain ParaNova candidate;
OCR a label reading “ParaNova / Paracetamol / NovaCare Laboratories /
500 mg” and submit → matched (still confirm against the packaging).

## Medicine information & safety details (`/medicines/:id`)

The detail page is a structured, accessible record view: overview header
(brand, generic name, manufacturer, verification badge with its
plain-language meaning), key facts, active ingredients, verified
warnings, verified storage instructions, source & verification, and
always-visible general safety guidance. Secondary detail (how to read
the page, record metadata) sits in keyboard-operable expandable
sections; safety and uncertainty are never hidden by default.

Source-transparency rules, enforced by the components and tests:

- Warnings and storage instructions are listed **only** when
  `verificationStatus === "verified"` and the sourced list is
  non-empty, attributed to the named source and last-verified date.
  Otherwise the page states explicitly that there are no verified
  warnings/storage instructions in the record, that this does **not**
  mean none exist, and to check the packaging leaflet and ask a
  pharmacist or healthcare professional. The app never creates warning
  text that is absent from the source.
- Demo records carry a banner: a fictitious record for demonstration —
  not a real product, not medical information. “Verified” means checked
  against the named source; it never means safe or right for a person.
- Missing fields (strength, ingredients, barcode, source link,
  verification date) show “Not available in this record” / “Not
  verified / no verification date” and are never inferred. Strength is
  labelled **packaging strength**, not an instruction on how much to
  take.
- The page gives no dosage recommendation, no start/stop advice and no
  diagnosis, and cannot say whether a medicine is safe for you.
- Actions: back to catalog, scan another medicine, and “View in AR”
  (`/ar?medicine=<id>`), which opens the AR experience with that record
  preselected.

## AR experience (`/ar`, `/ar?medicine=<id>`)

A camera-based **2D overlay** experience: information markers over the
live camera view, or over a neutral preview stage when the camera is
off. It is not VR and not spatial AR — there is **no detection,
tracking or lock-on**, and the camera is **not identifying packaging**
in this view (identification happens in the Scanner). The overlays show
the **selected catalog record only**.

- **Selection:** search/select any catalog record (demo badges shown),
  or arrive preselected via “View in AR” (`/ar?medicine=<id>`).
  Changing the selection updates the overlays. No selection and unknown
  ids get honest prompts with browse/scan actions — nothing is invented.
- **Camera:** permission is explained before it is requested; the rear
  camera is preferred; the stage is immersive within the layout with a
  visual scanning frame (a guide only). **Close AR** stops the stream
  and returns to the selection/details. Denied, no-camera, insecure
  (needs **HTTPS or localhost**) and busy-camera states are distinct,
  and every one of them keeps the **non-AR fallback** fully interactive:
  the same markers/cards over an illustrated stage labelled “Camera
  off — preview mode”. Tracks are stopped on close, on leaving the
  route, and when the tab is hidden. Video stays on the device — it is
  not uploaded or recorded.
- **Overlays:** product label (brand + generic + verification badge)
  and soft-teal markers (≥44px) for **Ingredients**, **Warnings**,
  **Storage** and **Details / Source**, anchored to the stage edges.
  Tapping a marker opens one translucent card at a time (bottom sheet
  on mobile, `aria-expanded`/`aria-pressed`, focus management, Escape
  closes). Warnings/storage follow the PROMPT 09 rules: demo records
  state there are no verified warnings/storage instructions in the
  record and to check the packaging. An expandable details panel shows
  key facts + source/verification and “Return to medicine details”.
- **Extension points (not implemented, no heavy dependencies):**
  `src/features/ar/` contains capability detection (camera, WebXR
  `immersive-ar`, Scene Viewer / Quick Look / `<model-viewer>` platform
  hints), a renderer/overlay interface with the current
  `Overlay2DRenderer`, and documented future renderers (Three.js/GLB,
  `<model-viewer>`, Android Scene Viewer, iOS AR Quick Look, WebXR).
  A future 3D renderer would only be offered when the device supports
  it **and** the record carries a model URL — demo records have none,
  so the capability panel honestly reports “3D model not available for
  this record”. The AR route is lazy-loaded and carries no
  Tesseract/ZXing code; rendering is video + CSS transforms only, with
  reduced-motion-safe animations.

### Testing AR on a phone

1. Serve the app over **HTTPS** (or a tunnel that provides HTTPS) —
   `npm run dev` is only a secure context on that computer's
   `localhost`; a phone opening a LAN IP over plain HTTP gets the
   insecure state and preview mode instead of the camera.
2. Open `/ar?medicine=demo-paracetamol-tablets`, tap each marker in
   preview mode, then tap **Activate camera**, allow permission, and
   confirm the same markers sit over the rear-camera view.
3. Try **Close AR** (camera indicator must turn off), denying
   permission, rotating portrait/landscape, and selecting a different
   record — overlays must always match the selected (fictitious) record.

Routes to try: `/`, `/scanner`, `/scanner?mode=ocr`, `/medicines`,
`/medicines/demo-paracetamol-tablets`, `/ar`,
`/ar?medicine=demo-paracetamol-tablets`, `/reminders`, `/favorites`,
`/history`, `/login`, `/settings`,
and `/design-system` for the live component showcase (palette,
typography and every component in its states).

## Voice guidance, languages & accessibility (PROMPT 11)

Medicine detail pages (`/medicines/:id`) and the AR page offer **voice
guidance**: "Read medicine information aloud" and "Read warnings aloud"
using the browser Web Speech API (`speechSynthesis`), with
play/pause/resume/stop, a language selector (English / Français /
العربية) and a voice selector when the device offers several voices
for the language. Voice reads the displayed information unchanged — it
never adds medical recommendations, dosage, diagnosis or
safe-for-a-person claims. For demo/unverified records the warnings
reading speaks the displayed uncertainty wording plus the demonstration
disclaimer; verified warnings are read verbatim with source
attribution. If `speechSynthesis` is unavailable, a clear message is
shown and the text remains readable; if no voice exists for the chosen
language, the default voice is used with the language set and a note
says pronunciation may not be correct. Available voices vary by
browser/device — Arabic voice quality depends on the device.

The interface language (Settings or the voice controls, kept in sync)
persists in `localStorage`; Arabic switches the whole layout to RTL
(`<html lang="ar" dir="rtl">`, CSS logical properties). Translation
coverage is honest: navigation, page titles, dashboard, catalog
search/filter, scanner tabs, medicine detail headings + safety
guidance, voice controls, the short safety disclaimer and Settings are
translated (Modern Standard Arabic + French); deeper explanatory copy
and the medicine record data itself remain in English so displayed
medicine information is never altered. Settings also offers a
standard/large text-size choice. Accessibility: skip-to-content link,
labelled landmarks, visible focus, ≥44px targets, `aria-live` voice
status, and global reduced-motion support.

## Accounts & personal data — Supabase (PROMPT 12)

Favorites (save/unsave from the catalog and detail pages), scan history
(minimal identification events recorded when you confirm a packaging
match — no OCR text, photos or prescription documents) and reminders
(create/edit/delete/enable; entered by you from your own prescription
or leaflet, **no dosage field anywhere**) work in two labelled modes:

- **Local/demo mode (default, no setup):** stored in this browser only,
  labelled "Local data — this device only". Auth pages explain the
  setup instead of pretending accounts exist.
- **Supabase mode:** set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY`
  from your own project after running
  `supabase/migrations/0001_initial_schema.sql`. Email/password auth
  (`/login`, `/register`, `/forgot-password`, `/reset-password`),
  private rows enforced by Row Level Security, public `medicines`
  reference table (client read-only). Personal routes redirect to
  `/login` only in this mode. **Never** put the service-role key in the
  frontend — it bypasses RLS.

Full setup steps, schema summary and honest limits (live Auth/RLS is
unverifiable until you connect your project; reminders are in-app only,
no browser notifications are scheduled):
[supabase/README.md](supabase/README.md).

## Tech stack

- React, Vite, TypeScript (strict)
- Tailwind CSS
- React Router
- ZXing (`@zxing/browser` + `@zxing/library`, lazy-loaded on the first
  "Start scanning" press only)
- Tesseract.js (lazy-loaded only when OCR mode runs; worker/core/
  language data from the jsDelivr CDN on first use, image processed
  locally)
- Supabase JS (`@supabase/supabase-js`, lazy-loaded only when configured)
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
never put secrets in them. In particular the Supabase **service-role
key must never appear in frontend env files or code**; only the public
anon key (`VITE_SUPABASE_ANON_KEY`) belongs there, with Row Level
Security as the enforcement layer. `.env*` is git-ignored except
`.env.example` (placeholders only).

## Testing

```bash
npm test            # 242 tests, 26 files (Vitest + Testing Library)
npm run lint        # ESLint
npm run build       # tsc -b + Vite production build
npm run format:check
```

Camera, ZXing, Tesseract and Supabase are mocked in tests — no physical
camera or live backend is needed. [docs/QA_REPORT.md](docs/QA_REPORT.md)
records the final QA pass: functional audit, responsive matrix
(360/390/768/1280), bundle numbers, security/accessibility audits, and
the honest list of what is still untested.

## Supabase setup (optional)

Without credentials the app runs in local/demo mode. For real accounts
and synced favorites/history/reminders: create a Supabase project, run
`supabase/migrations/0001_initial_schema.sql` in its SQL editor, then
set `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` (anon key only —
never the service-role key). Step-by-step: [supabase/README.md](supabase/README.md).

## Deployment

Prepared for Vercel (`vercel.json`: build `npm run build`, output
`dist`, SPA rewrites, security headers) but not deployed automatically.
Full guide, env vars, Supabase redirect URLs and the HTTPS camera
requirement: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Limitations

- All medicine records are fictitious demonstration data; there is no
  verified medicine database yet, so warnings/storage are honestly
  absent rather than invented.
- Real phone camera behaviour, live Supabase/RLS, Arabic OCR accuracy
  and 3D AR are untested (see QA report); AR is a 2D overlay.
- Reminders are stored and listed in-app only — no push notifications.
- OCR engine assets load from the jsDelivr CDN on first use (the image
  itself is processed locally).
- This app must never diagnose, prescribe or recommend dosage. Always
  follow your doctor or pharmacist and the official medicine leaflet.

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
│   ├── identification/  # Matching results UI
│   │   ├── medicines/
│   │   ├── ar/
│   │   ├── voice/      # speechSynthesis guidance + spoken-text builder
│   │   ├── auth/       # Supabase auth context + pages, protected routes
│   │   ├── user/       # Favorites/history pages, data-mode labels
│   │   ├── reminders/
│   │   └── settings/
│   ├── hooks/
│   ├── i18n/           # EN/FR/AR dictionary + language/RTL context
│   ├── services/       # MedicineService, matching engine, env/config
│   ├── data/demo/      # Fictitious demo catalog + dashboard demo data
│   ├── types/          # Domain types
│   ├── utils/
│   ├── styles/         # Global CSS + Tailwind theme
│   └── main.tsx
├── supabase/           # SQL migration (schema + RLS) + setup README
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DESIGN_SYSTEM.md
│   ├── DEPLOYMENT.md   # Vercel/hosting, env, Supabase redirects
│   └── QA_REPORT.md    # Final QA: tested vs honestly untested
├── vercel.json         # SPA rewrites + security/cache headers
├── .env.example
├── index.html
└── package.json
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for architecture notes,
[docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) for design tokens, measured
contrast ratios and component usage, [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
to deploy, and [docs/QA_REPORT.md](docs/QA_REPORT.md) for the final QA
report.
