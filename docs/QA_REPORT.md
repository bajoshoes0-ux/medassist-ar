# MedAssist AR — QA Report (PROMPT 13, final)

Date: 2026-12-22 · Base: `b34f925` (PROMPT 12) · Environment: Node 24,
Vitest + Testing Library (jsdom), production build served with
`vite preview`, headless Chromium (CDP) for route/responsive/keyboard
walks. **No physical phone, no live Supabase project and no real camera
were available** — everything that needs them is listed as untested
below, not assumed.

## Final gate

| Check                  | Result                                                            |
| ---------------------- | ----------------------------------------------------------------- |
| `npm run lint`         | Clean                                                             |
| `npm test`             | 242/242 tests, 26 files (was 234 at PROMPT 12)                    |
| `npm run build`        | Clean, no chunk-size warnings                                     |
| `npm run format:check` | Clean                                                             |
| Preview smoke          | HTTP 200 + correct `<h1>`/title on all 18 routes (see route walk) |
| Console errors         | None during the headless route/responsive walks                   |

## Findings fixed in PROMPT 13

1. **Flaky test (1/234 in the baseline run).** A lazy-route heading
   assertion timed out at Testing Library's default 1 s under parallel
   load (the file passed alone). `src/test/setup.ts` now sets
   `asyncUtilTimeout: 5000`; assertions unchanged.
2. **Supabase in the initial bundle.** `AuthContext` statically imported
   the client, so every visitor downloaded supabase-js. Config
   detection moved to `src/lib/supabaseConfig.ts` (no supabase-js
   import); the client chunk loads dynamically only when real
   credentials are configured. Initial JS: **632 kB → 413 kB**
   (gzip 184 kB → 128 kB); `supabaseClient` is now a separate 220 kB
   (gzip 57 kB) on-demand chunk.
3. **ZXing in the scanner route chunk.** The decoder loaded with
   `/scanner` even for manual entry/OCR. It now loads on the first
   "Start scanning" press via `src/features/scanner/zxingReader.ts`.
   `ScannerPage`: **515 kB → 37 kB** (gzip 136 kB → 11 kB);
   `zxingReader` is a separate 477 kB (gzip 125 kB) on-demand chunk.
4. **Raw database errors could reach the UI.**
   `SupabaseUserDataService` rethrew PostgREST messages (which can
   mention RLS policies/schema). It now throws one generic message;
   user-safe validation errors keep their specific wording. Covered by
   an updated test.
5. **External-link hardening.** The source link now uses
   `rel="noopener noreferrer"` (was `noreferrer`), asserted in tests;
   a `javascript:` `sourceUrl` is regression-tested to never render as
   a link (only http(s) renders).
6. **Database URL constraints.** `medicines.source_url` now requires
   `^https?://` and `model_url` requires `^https://` in the migration
   (previously length-only), asserted by the SQL static tests.
7. **Missing route coverage.** Favorites, history and the four auth
   routes had no direct heading tests; added (local/demo mode), plus
   the security tests above: **+8 tests**.

No critical functional defects were found in the audited flows; the
items above are the complete fix list. No dosage, diagnosis or
prescribing content exists anywhere (grepped; reminders deliberately
have no dosage field, scan history stores no OCR text/photos).

## Functional audit (tested)

- **Navigation/layout:** sidebar + mobile bottom nav (central Scanner),
  skip link, aria-current, notification empty state, guest profile menu,
  404 with a way back — unit tests + headless walk of all 18 routes
  (`/`, `/scanner`, `/scanner?mode=ocr`, `/medicines`,
  `/medicines/:id` known + unknown, `/ar`, `/ar?medicine=…`,
  `/reminders`, `/favorites`, `/history`, `/login`, `/register`,
  `/forgot-password`, `/reset-password`, `/settings`,
  `/design-system`, unknown path), each rendering its expected heading
  with zero console errors.
- **Dashboard:** welcome/hero, quick actions, labelled demonstration
  recent scans/statistics, safety section.
- **Catalog:** search by brand/generic/ingredient (partial,
  case-insensitive), form filter, empty state, detail links.
- **Barcode:** formats/hints, manual entry validation, catalog lookup
  match/unknown, safety confirmation gate, duplicate guard.
- **OCR:** capture/upload validation (type/size), preprocessing,
  progress/cancel/retry, raw text preserved + editable, candidate
  fields unverified, nothing inferred (Tesseract mocked in tests;
  real-engine smoke was done in PROMPT 07 on a fictitious sample).
- **Matching:** corroboration rules, uncertain/multiple/not-found,
  conflicts, French accents, Arabic preserved, no fake confidence.
- **Medicine details:** verified vs demo vs unverified rendering,
  warnings/storage only when verified, source + date attribution,
  honest empty states, always-visible safety guidance.
- **AR:** catalog selection + `?medicine=` preselect, 2D overlay
  markers/cards/bottom sheet, honesty labelling, non-AR preview
  fallback, capability gating for future 3D renderers.
- **Voice/i18n:** EN/FR/AR + RTL, speech start/stop/rate, spoken-text
  builder, text size, persisted preferences.
- **Auth/user data:** validation, friendly non-leaking auth errors,
  protected-route behaviour, favorites/history/reminders CRUD in local
  mode and against a mocked Supabase client (query shapes, user
  scoping), RLS policies asserted statically against the SQL.

## Camera states

Mocked/headless tests pass for: permission denied, no camera, insecure
context, busy camera, stop, unmount/navigation-away (controls + every
track stopped), stream resolving after stop, multiple-camera
enumeration + switch, tab-hidden stop (AR). Headless Chromium with no
camera showed the scanner's honest "No usable camera found" state with
manual entry still available, which also exercised the lazy ZXing
chunk load. **A real phone camera (permission prompt, focus, real
barcode decode, rear-camera selection) is untested.**

## Responsive matrix

Headless Chromium, production build, widths **360 / 390 / 768 / 1280**
× dashboard, catalog, scanner, medicine detail, AR, reminders
(24 combinations): **no horizontal overflow anywhere** (document
scroll width never exceeded the viewport; no element crossed the
viewport edge). Final dashboard screenshots (mobile 390×844, desktop
1280×900) were visually inspected: sidebar/bottom-nav, hero, CTAs and
quick actions render as designed.

## Performance

Production chunks after the PROMPT 13 lazy-loading fixes (before →
after):

| Chunk               | Before               | After                    | Loads when                                                         |
| ------------------- | -------------------- | ------------------------ | ------------------------------------------------------------------ |
| `index` (app shell) | 632 kB / gzip 184 kB | **413 kB / gzip 128 kB** | Always                                                             |
| `ScannerPage`       | 515 kB / gzip 136 kB | **37 kB / gzip 11 kB**   | `/scanner` route                                                   |
| `zxingReader`       | (inside ScannerPage) | 477 kB / gzip 125 kB     | First "Start scanning"                                             |
| `supabaseClient`    | (inside index)       | 220 kB / gzip 57 kB      | Only when Supabase configured                                      |
| `OcrPanel`          | 22 kB / gzip 8 kB    | unchanged                | OCR tab only; Tesseract engine itself dynamic-imports on first run |
| Route pages         | 1–26 kB each         | unchanged                | Per route, with skeleton fallback                                  |
| CSS                 | 45 kB / gzip 9 kB    | unchanged                | Always                                                             |
| Inter font          | subset woff2 files   | unchanged                | Browser downloads only the unicode subsets it needs                |

All routes are code-split with a skeleton loading state. No manual
vendor chunking was added: after the two lazy fixes no chunk exceeds
the 500 kB warning threshold, and further splitting would only add
requests. No memoization changes were made — no re-render problem was
measured, so none was "fixed" speculatively.

## Security audit

- Grep: no secrets, no service-role key, no API keys/tokens in source,
  docs or `.env.example` (placeholders only); `.env*` git-ignored
  except the example.
- Only `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are read; URL must
  be HTTPS (or localhost), placeholders fall back to local/demo mode.
- RLS reviewed in the migration: private tables own-row only with
  `WITH CHECK` on writes, `medicines` public-select with no client
  write policies, profile trigger `SECURITY DEFINER` with pinned
  `search_path`. **Not exercised against a live project.**
- Input validation mirrors DB checks (lengths, enums, future reminder
  times, email/password rules); auth errors never reveal account
  existence on reset and never echo credentials; database errors are
  generic (fix 4 above).
- No `dangerouslySetInnerHTML`/`innerHTML`/`eval`, no `console.*` in
  production source.
- `localStorage` holds only: language, text size, and — in local/demo
  mode — the user's own favorites/scan metadata/reminders on their
  device (labelled in the UI). Supabase session storage is supabase-js
  default when configured.
- External links: only the medicine source link, http(s)-only,
  `rel="noopener noreferrer"`, new-tab announced to screen readers.
- Deployment headers in `vercel.json` (see DEPLOYMENT.md). No CSP is
  set: the OCR engine loads worker/core/language assets from the
  jsDelivr CDN, so a CSP must be authored and tested against that
  before enabling — noted, not silently skipped.

## Accessibility audit

- Keyboard walk (headless, dashboard): skip link → brand → sidebar nav
  → notifications → profile menu → hero CTAs, in logical order, all
  reachable; `:focus-visible` outline defined globally.
- Landmarks/labels: `main`, labelled `nav`s, labelled form controls
  (scanner manual entry, auth, reminders, settings), dialog/menu roles
  with Escape handling (unit-tested).
- Contrast spot checks from computed styles: page heading 11.35:1,
  primary button text 5.01:1 (both pass WCAG AA); token-level ratios
  are documented in `docs/DESIGN_SYSTEM.md`.
- Arabic: `lang=ar`, `dir=rtl`, translated heading, no overflow at
  390 px (headless check).
- `prefers-reduced-motion: reduce` is honoured in CSS and matched
  under emulation.
- Not done: full screen-reader pass (NVDA/VoiceOver/TalkBack) and a
  formal WCAG audit — recommended before any public launch.

## Honestly untested / limitations

- **Real camera** on a physical phone (barcode decode quality, focus,
  lighting, permission UX, rear/front switching) — needs the HTTPS
  deployment + a device.
- **Live Supabase**: project creation, running the migration, RLS
  enforcement, email confirmation, password reset, session refresh —
  only mocked/static coverage exists.
- **Arabic OCR quality** (and real-packaging OCR generally): engine
  wiring is tested, recognition accuracy on real Arabic/French
  packaging is not.
- **3D AR**: only the 2D overlay + preview fallback exist; the
  Three.js/GLB/WebXR layer is a gated extension point with no models.
- **Real medicine data**: the catalog is fictitious demonstration data;
  no verified source is integrated, so warnings/storage are honestly
  absent for every demo record.
- Voice output quality per device/browser voices; reminder delivery
  (reminders are stored/listed only — no push/notification scheduling).
- Browser matrix beyond Chromium headless (Safari iOS camera/OCR
  behaviour in particular), and performance on low-end phones.

## Verdict

The prototype is internally consistent, fully green on its automated
gate, responsive without overflow, and packaged for a one-click Vercel
deployment in demo mode. It is **not** a medical product: before any
real-world use it needs a verified medicine data source, live Supabase

- RLS verification, real-device camera/OCR testing, and the
  accessibility passes listed above.
