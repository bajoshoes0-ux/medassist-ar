/**
 * Supabase client creation (PROMPT 12; lazy-loaded since PROMPT 13).
 *
 * Configuration detection lives in `./supabaseConfig` (no supabase-js
 * import) so the initial bundle stays free of the Supabase client in
 * local/demo mode. This module is reached through a dynamic import from
 * AuthContext only when real credentials are configured.
 *
 * SECURITY: only the public anon/publishable key may ever be used here.
 * The service-role key bypasses Row Level Security and must NEVER appear
 * in frontend code or the repository — see supabaseConfig.ts.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { getSupabaseConfig, type SupabaseConfig } from './supabaseConfig';

export { getSupabaseConfig, isSupabaseConfigured } from './supabaseConfig';
export type { SupabaseConfig } from './supabaseConfig';

type EnvLike = Record<string, string | undefined>;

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
