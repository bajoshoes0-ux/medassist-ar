# MedAssist AR — Deployment

The app is a static Vite SPA. It is **prepared** for deployment (PROMPT 13)
but deploying is a deliberate manual step — nothing in this repository
deploys itself.

## Option A — Vercel (recommended)

`vercel.json` at the repository root already declares everything Vercel
needs:

| Setting          | Value                                                                                                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework preset | Vite                                                                                                                                                                            |
| Build command    | `npm run build`                                                                                                                                                                 |
| Output directory | `dist`                                                                                                                                                                          |
| SPA rewrites     | `/(.*)` → `/index.html` (deep links such as `/medicines/:id`, `/scanner?mode=ocr`, `/reset-password` survive a refresh)                                                         |
| Headers          | `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(self), microphone=(), geolocation=(), payment=()`, immutable caching for hashed `/assets/*` |

Steps:

1. Import `github.com/bajoshoes0-ux/medassist-ar` in Vercel (or run
   `vercel` / `vercel --prod` from a local clone with the Vercel CLI).
2. Keep the root directory at the repository root; the build settings
   above are picked up from `vercel.json`.
3. Add the environment variables below **before** the first production
   build if you want Supabase mode (they are baked in at build time).
   Without them the deployed app runs in clearly labelled local/demo
   mode — that is a valid demo deployment.
4. Deploy, then run the post-deploy checklist below.

## Environment variables

Only `VITE_*` variables reach the browser and they are **public** by
design. Set them in Vercel → Project → Settings → Environment Variables
(Production, and Preview if wanted):

| Variable                 | Value                                    |
| ------------------------ | ---------------------------------------- |
| `VITE_SUPABASE_URL`      | `https://<your-project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The project's **anon / publishable** key |

Never set the Supabase **service-role** key anywhere in this frontend —
not in Vercel env vars, not in `.env` files, not in code. It bypasses
Row Level Security and belongs only on a trusted server. The browser
uses the anon key and RLS (see `supabase/migrations/0001_initial_schema.sql`)
protects each user's rows. Changing env vars requires a redeploy.

## Supabase setup (for accounts + synced personal data)

Full walkthrough: [`supabase/README.md`](../supabase/README.md). Summary:

1. Create a Supabase project.
2. Run `supabase/migrations/0001_initial_schema.sql` once in the SQL
   editor (tables, indexes, triggers, RLS policies).
3. Copy the project URL + anon key into the env vars above.
4. In Supabase → Authentication → URL Configuration, set:
   - **Site URL**: your production origin, e.g. `https://<your-app>.vercel.app`
   - **Redirect URLs**: `https://<your-app>.vercel.app/login`,
     `https://<your-app>.vercel.app/reset-password`, plus the local dev
     equivalents `http://localhost:5173/login` and
     `http://localhost:5173/reset-password` (and any Vercel preview
     origin you actually use, e.g. `https://*-<scope>.vercel.app/**` if
     you accept preview auth redirects).
     The app builds these redirects from `window.location.origin`, so an
     origin that is not allow-listed will fail email confirmation /
     password reset.

## HTTPS and the camera

`getUserMedia` (barcode scanner, AR camera) only works in a secure
context: **HTTPS or localhost**. Vercel serves HTTPS by default, so a
deployed build can use a phone camera; a LAN `http://192.168.x.x` dev
URL cannot (the app shows its honest "insecure context" state there).
No extra configuration is needed, but camera permission must be granted
per origin in the phone browser.

## Other static hosts

Any static host works with the same recipe: build `npm run build`,
serve `dist/`, rewrite unknown paths to `index.html`, serve over HTTPS.
Examples: Netlify (`/* /index.html 200` redirect), Cloudflare Pages
(SPA fallback), GitHub Pages (needs a `404.html` copy of `index.html`
and a base-path adjustment — not preconfigured here).

## Post-deploy checklist

- [ ] Open `/`, `/medicines`, `/scanner`, `/ar`, `/reminders` directly
      (deep-link refresh returns the app, not a 404).
- [ ] On a real phone over HTTPS: allow the camera on `/scanner`,
      scan a real EAN-13, confirm the result/unknown flow; open `/ar`
      and confirm the camera overlay + non-AR fallback.
- [ ] If Supabase is configured: register, confirm the email link lands
      on `/login`, sign in, add a favorite/reminder, sign out/in and
      confirm the data persisted; try password reset end to end.
- [ ] Confirm the demo labelling and safety disclaimer are visible and
      no real medicine data is implied.
- [ ] Check the browser console is error-free on the main routes.

## What is NOT deployed by this setup

- No backend/server code (Supabase is the only backend, and only when
  you configure your own project).
- No real medicine database: the catalog is fictitious demonstration
  data until a verified source is integrated.
- OCR worker/core/language assets load from the jsDelivr CDN on first
  OCR run (the packaging image itself is processed locally and never
  uploaded by this app).
