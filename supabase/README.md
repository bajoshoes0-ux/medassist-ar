# Supabase setup — MedAssist AR (PROMPT 12)

MedAssist AR runs in two clearly labelled modes:

- **Local/demo mode (default):** no Supabase variables set. Accounts are
  unavailable; favorites, scan history and reminders work in this
  browser's `localStorage` only and are labelled "Local data — this
  device only". The medicine catalog is the fictitious demonstration
  dataset bundled with the app.
- **Supabase mode:** your own Supabase project is configured. Real
  accounts (email + password), private per-user favorites / scan history
  / reminders protected by Row Level Security, and a public `medicines`
  reference table you control.

No credentials are shipped with this repository. You create and own the
project; nothing here invents or embeds keys.

## Setup steps (your project, ~5 minutes)

1. Create a project at <https://supabase.com> (free tier is enough).
2. Open **SQL Editor** in the project dashboard, paste the whole of
   [`migrations/0001_initial_schema.sql`](migrations/0001_initial_schema.sql),
   and run it once. (Or use the Supabase CLI: `supabase db push` with
   this `supabase/` folder.)
3. In **Authentication → URL Configuration**, set the Site URL to your
   app origin (e.g. `http://localhost:5173` for local dev) and add
   redirect URLs: `<origin>/login` (email confirmation) and
   `<origin>/reset-password` (password recovery).
4. Decide on email confirmation in **Authentication → Providers →
   Email**: with "Confirm email" on, new users must click the emailed
   link before signing in (the app tells them so); with it off, they
   can sign in immediately.
5. Copy `.env.example` to `.env.local` and fill in, from
   **Project Settings → API**:
   - `VITE_SUPABASE_URL` — the project URL
   - `VITE_SUPABASE_ANON_KEY` — the public **anon / publishable** key
6. Restart `npm run dev`. The profile menu now offers real sign-in;
   `/reminders`, `/favorites` and `/history` redirect to `/login` until
   you sign in, and their data is labelled "Private — your account
   only".

## Security rules

- **Never** put the **service-role key** in `.env.local`, frontend code
  or this repository. It bypasses Row Level Security and belongs only
  on a trusted server. The browser only ever uses the anon key; RLS is
  the enforcement layer.
- `.env*` files are git-ignored (except `.env.example`, placeholders
  only). Verify with `git check-ignore .env.local`.
- The public `medicines` table is readable by everyone and writable by
  nobody through the client API (no write policies). Seed or maintain
  it from the SQL editor or a trusted server using the service role.
  Only mark a record `verified` when its warnings/storage text really
  comes from the named source — the UI presents those fields as fact
  only for verified records.

## Schema summary

| Table                | Kind                 | Contents                                                                                                                                                           |
| -------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `profiles`           | private              | display name, preferred language; auto-created by the `handle_new_user` trigger on signup                                                                          |
| `medicines`          | **public** reference | catalog fields mirroring the frontend `Medicine` model; unique barcode; `verification_status` check                                                                |
| `scan_history`       | private              | minimal identification metadata: scan type, barcode value, match status, timestamp. **No raw OCR text, images or prescription documents**                          |
| `reminders`          | private              | user-entered title/label/time/repeat/notes. **No dosage column** — the app never calculates or recommends a dose                                                   |
| `favorite_medicines` | private              | exactly one of `medicine_id` (real record) or `demo_medicine_key` (fictitious demo record); generated `medicine_key` + `UNIQUE(user_id, medicine_key)` covers both |

Row Level Security is enabled on every table: private tables allow
own-row CRUD only (`auth.uid() = user_id`, with `WITH CHECK` on writes);
`medicines` allows public `SELECT` and no client writes at all.
`updated_at` triggers maintain timestamps.

## Honest limits

- This integration was built and tested **without a live project**:
  mocked-client tests assert the auth calls and query shapes, and the
  SQL is covered by static assertions. Live Auth/RLS behaviour can only
  be verified against your project after step 2 — sign up, confirm,
  sign in, and check that a second account cannot see the first
  account's rows.
- Reminders are in-app only in this prototype; no browser/push
  notifications are scheduled. Do not rely on it as a sole reminder.
- The bundled catalog remains fictitious demonstration data until you
  seed `medicines` with real, sourced records and wire the catalog
  service to it (the `MedicineService` abstraction is ready for that).
