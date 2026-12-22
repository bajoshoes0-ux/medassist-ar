/**
 * Supabase configuration detection (PROMPT 12, split out in PROMPT 13).
 *
 * This module deliberately does NOT import `@supabase/supabase-js`, so the
 * app shell can decide between Supabase mode and local/demo mode without
 * pulling the Supabase client into the initial bundle. The client itself
 * lives in `./supabaseClient` and is loaded with a dynamic import only
 * when real credentials are configured (see AuthContext).
 *
 * SECURITY: only the public anon/publishable key may ever be used in the
 * frontend. Every `VITE_*` value is bundled into the browser build and is
 * publicly visible. The service-role key bypasses Row Level Security and
 * must NEVER appear in frontend code, in `.env` files for this app, or in
 * the repository — it belongs only on a trusted server.
 */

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
