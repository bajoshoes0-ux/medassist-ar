-- MedAssist AR — initial schema (PROMPT 12)
-- =====================================================================
-- Run this once in your own Supabase project (SQL editor or CLI) before
-- setting VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in the frontend.
-- See supabase/README.md for step-by-step setup.
--
-- Data separation:
--   * PUBLIC reference data: `medicines` (readable by everyone, writable
--     by nobody through the client API — seed/maintain it with the
--     service-role key from a trusted server or the SQL editor only).
--   * PRIVATE user data: `profiles`, `scan_history`, `reminders`,
--     `favorite_medicines` — Row Level Security restricts every row to
--     its owner (`auth.uid() = user_id`).
--   * DEMONSTRATION data: the fictitious demo catalog stays in the
--     frontend bundle; demo favorites/scans reference it through
--     `demo_medicine_key` text, never through the `medicines` FK, so a
--     demo record can never be confused with a real reference record.
--
-- Safety / privacy by design:
--   * No dosage column exists anywhere. Reminders are entered by the
--     user from their own prescription or leaflet; the app never
--     calculates, recommends or stores a dose.
--   * `scan_history` is minimal metadata (type, barcode value, match
--     status, timestamp). Raw OCR text, packaging photos and
--     prescription documents are deliberately NOT stored.
--   * No sensitive health data (conditions, prescriptions) is modelled.
--
-- SECURITY: the service-role key bypasses RLS. It must never be used in
-- frontend code or committed to the repository. The browser only ever
-- uses the public anon key, and RLS below is the enforcement layer.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Shared updated_at trigger
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- profiles: one row per authenticated user (created by trigger below)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 80),
  preferred_language text not null default 'en'
    check (preferred_language in ('en', 'fr', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create the profile automatically when a user signs up.
-- SECURITY DEFINER so the insert succeeds during signup, when the new
-- user has no session yet; search_path is pinned for safety.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, preferred_language)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80), ''),
    case
      when new.raw_user_meta_data ->> 'preferred_language' in ('en', 'fr', 'ar')
        then new.raw_user_meta_data ->> 'preferred_language'
      else 'en'
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- medicines: PUBLIC reference catalog (mirrors the frontend Medicine
-- model in src/types/medicine.ts). Client reads only; writes happen
-- through the SQL editor / service role on a trusted server.
-- Warnings/storage are only meaningful for verification_status =
-- 'verified'; the frontend never presents them as fact otherwise.
-- ---------------------------------------------------------------------
create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null check (char_length(brand_name) between 1 and 200),
  generic_name text not null check (char_length(generic_name) between 1 and 200),
  manufacturer text not null check (char_length(manufacturer) between 1 and 200),
  active_ingredients text[] not null default '{}',
  form text not null check (char_length(form) between 1 and 80),
  strength text check (strength is null or char_length(strength) <= 80),
  barcode text unique check (barcode is null or char_length(barcode) between 1 and 64),
  description text check (description is null or char_length(description) <= 2000),
  warnings text[] not null default '{}',
  storage_instructions text[] not null default '{}',
  source_name text not null check (char_length(source_name) between 1 and 200),
  source_url text check (
    source_url is null
    or (char_length(source_url) <= 500 and source_url ~ '^https?://')
  ),
  last_verified_at date,
  verification_status text not null default 'unverified'
    check (verification_status in ('verified', 'demo', 'unverified')),
  model_url text check (
    model_url is null
    or (char_length(model_url) <= 500 and model_url ~ '^https://')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index medicines_brand_name_idx on public.medicines (lower(brand_name));
create index medicines_generic_name_idx on public.medicines (lower(generic_name));
create index medicines_form_idx on public.medicines (form);
-- barcode already has a unique index from the UNIQUE constraint.

create trigger medicines_set_updated_at
  before update on public.medicines
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- scan_history: PRIVATE, minimal identification metadata only.
-- No raw OCR text, no images, no prescription documents — by design.
-- ---------------------------------------------------------------------
create table public.scan_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  medicine_id uuid references public.medicines (id) on delete set null,
  demo_medicine_key text
    check (demo_medicine_key is null or char_length(demo_medicine_key) between 1 and 200),
  medicine_label text
    check (medicine_label is null or char_length(medicine_label) <= 200),
  scan_type text not null check (scan_type in ('barcode', 'ocr', 'manual')),
  barcode_value text
    check (barcode_value is null or char_length(barcode_value) between 1 and 64),
  matched_status text not null
    check (matched_status in ('matched', 'multiple_matches', 'uncertain', 'not_found')),
  created_at timestamptz not null default now(),
  check (medicine_id is null or demo_medicine_key is null)
);

create index scan_history_user_created_idx
  on public.scan_history (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- reminders: PRIVATE, entered by the user from their own prescription
-- or leaflet. Deliberately NO dosage field.
-- ---------------------------------------------------------------------
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  medicine_id uuid references public.medicines (id) on delete set null,
  demo_medicine_key text
    check (demo_medicine_key is null or char_length(demo_medicine_key) between 1 and 200),
  medicine_label text not null check (char_length(medicine_label) between 1 and 200),
  title text not null check (char_length(title) between 1 and 120),
  notes text not null default '' check (char_length(notes) <= 500),
  remind_at timestamptz not null,
  repeat_rule text not null default 'none'
    check (repeat_rule in ('none', 'daily', 'weekly')),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (medicine_id is null or demo_medicine_key is null)
);

create index reminders_user_remind_at_idx
  on public.reminders (user_id, remind_at);

create trigger reminders_set_updated_at
  before update on public.reminders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- favorite_medicines: PRIVATE.
-- Exactly one of medicine_id (real public record) / demo_medicine_key
-- (fictitious demo record) is set. `medicine_key` is a generated
-- coalesce of the two so a single UNIQUE(user_id, medicine_key)
-- constraint + upsert conflict target covers both kinds — a plain
-- composite PK cannot, because one of the two columns is always null.
-- ---------------------------------------------------------------------
create table public.favorite_medicines (
  user_id uuid not null references auth.users (id) on delete cascade,
  medicine_id uuid references public.medicines (id) on delete cascade,
  demo_medicine_key text
    check (demo_medicine_key is null or char_length(demo_medicine_key) between 1 and 200),
  medicine_label text not null check (char_length(medicine_label) between 1 and 200),
  medicine_key text generated always as
    (coalesce(medicine_id::text, demo_medicine_key)) stored,
  created_at timestamptz not null default now(),
  check ((medicine_id is null) <> (demo_medicine_key is null)),
  unique (user_id, medicine_key)
);

create index favorite_medicines_user_created_idx
  on public.favorite_medicines (user_id, created_at desc);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.medicines enable row level security;
alter table public.scan_history enable row level security;
alter table public.reminders enable row level security;
alter table public.favorite_medicines enable row level security;

-- profiles: own row only (select / insert / update; no client delete —
-- deleting the auth user cascades).
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- medicines: public reference data — anyone may read, nobody may write
-- through the client API (no insert/update/delete policies at all).
create policy "medicines_public_select" on public.medicines
  for select to anon, authenticated
  using (true);

-- scan_history: own rows only, full CRUD.
create policy "scan_history_select_own" on public.scan_history
  for select to authenticated
  using (auth.uid() = user_id);

create policy "scan_history_insert_own" on public.scan_history
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "scan_history_update_own" on public.scan_history
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "scan_history_delete_own" on public.scan_history
  for delete to authenticated
  using (auth.uid() = user_id);

-- reminders: own rows only, full CRUD.
create policy "reminders_select_own" on public.reminders
  for select to authenticated
  using (auth.uid() = user_id);

create policy "reminders_insert_own" on public.reminders
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "reminders_update_own" on public.reminders
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "reminders_delete_own" on public.reminders
  for delete to authenticated
  using (auth.uid() = user_id);

-- favorite_medicines: own rows only, full CRUD (update covers the
-- upsert path when re-saving an existing favorite).
create policy "favorite_medicines_select_own" on public.favorite_medicines
  for select to authenticated
  using (auth.uid() = user_id);

create policy "favorite_medicines_insert_own" on public.favorite_medicines
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "favorite_medicines_update_own" on public.favorite_medicines
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "favorite_medicines_delete_own" on public.favorite_medicines
  for delete to authenticated
  using (auth.uid() = user_id);
