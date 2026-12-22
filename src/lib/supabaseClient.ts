/**
 * Supabase client configuration (PROMPT 12).
 *
 * The app runs in two clearly labelled modes:
 * - Supabase mode: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are
 *   both set to real values from the user's own Supabase project.
 * - Local/demo mode: either variable is absent or still a placeholder.
 *   Nothing crashes; auth pages explain the setup and personal features
 *   (favorites, scan history, reminders) work against localStorage on
 *   this device only, labelled as such.
 *
 * SECURITY: only the public anon/publishable key may ever be used here.
 * Every `VITE_*` value is bundled into the browser build and is publicly
 * visible. The service-role key bypasses Row Level Security and must
 * NEVER appear in frontend code, in `.env` files for this app, or in the
 * repository — it belongs only on a trusted server. Row Level Security
 * (see supabase/migrations/0001_initial_schema.sql) is what protects
 * per-user rows when the anon key is used from the browser.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

type EnvLike = Record<string, string | undefined>;

const PLACEHOLDER_PATTERN = /your[-_]|placeholder|example|xxxx/i;

function isUsableValue(value: string | undefined): value is string {
  return typeof value === 'string' && value.trim().length > 0 && !PLACEHOLDER_PATTERN.test(value);
}

function isValidSupabaseUrl(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.protocol === 'https:') return true;
    // Local Supabase stack during development.
    return (
      url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

/**
 * Read and validate Supabase configuration from environment variables.
 * Returns null (local/demo mode) when anything is missing, placeholder,
 * or malformed — never throws.
 */
export function getSupabaseConfig(env: EnvLike = import.meta.env): SupabaseConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim();
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!isUsableValue(url) || !isUsableValue(anonKey)) return null;
  if (!isValidSupabaseUrl(url)) return null;
  return { url, anonKey };
}

/** True when real Supabase credentials are configured via env. */
export function isSupabaseConfigured(env: EnvLike = import.meta.env): boolean {
  return getSupabaseConfig(env) !== null;
}

/** Create a client for an explicit config (used by tests and the singleton). */
export function createSupabaseClient(config: SupabaseConfig): SupabaseClient {
  return createClient(config.url, config.anonKey, {
    auth: {
      // Session persists across reloads and is refreshed automatically;
      // the recovery/email-confirmation redirect is detected from the URL.
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey: string | null = null;

/**
 * Lazy singleton client, or null in local/demo mode. Creating the client
 * is deferred until first use so importing this module never crashes or
 * touches the network when Supabase is not configured.
 */
export function getSupabaseClient(env: EnvLike = import.meta.env): SupabaseClient | null {
  const config = getSupabaseConfig(env);
  if (!config) return null;
  const key = `${config.url}\n${config.anonKey}`;
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = createSupabaseClient(config);
    cachedConfigKey = key;
  }
  return cachedClient;
}
