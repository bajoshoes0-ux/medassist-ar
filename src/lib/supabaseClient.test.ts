import { describe, expect, it } from 'vitest';

import { getSupabaseClient, getSupabaseConfig, isSupabaseConfigured } from './supabaseClient';

describe('supabaseClient config (PROMPT 12)', () => {
  it('is unconfigured (local/demo mode) when env is absent', () => {
    expect(getSupabaseConfig({})).toBeNull();
    expect(isSupabaseConfigured({})).toBe(false);
    expect(getSupabaseClient({})).toBeNull();
  });

  it('rejects placeholder values from .env.example', () => {
    const env = {
      VITE_SUPABASE_URL: 'https://your-project-ref.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'your-anon-public-key',
    };
    expect(getSupabaseConfig(env)).toBeNull();
    expect(isSupabaseConfigured(env)).toBe(false);
  });

  it('rejects malformed or non-https URLs without crashing', () => {
    expect(
      getSupabaseConfig({ VITE_SUPABASE_URL: 'not a url', VITE_SUPABASE_ANON_KEY: 'abc123' }),
    ).toBeNull();
    expect(
      getSupabaseConfig({
        VITE_SUPABASE_URL: 'http://example.com',
        VITE_SUPABASE_ANON_KEY: 'abc123',
      }),
    ).toBeNull();
  });

  it('accepts a real-looking https project URL + anon key', () => {
    const env = {
      VITE_SUPABASE_URL: 'https://abcdefghijklmnopqrst.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-key-value-for-tests',
    };
    expect(getSupabaseConfig(env)).toEqual({
      url: env.VITE_SUPABASE_URL,
      anonKey: env.VITE_SUPABASE_ANON_KEY,
    });
    expect(isSupabaseConfigured(env)).toBe(true);
    const client = getSupabaseClient(env);
    expect(client).not.toBeNull();
    // Lazy singleton: same instance on second call.
    expect(getSupabaseClient(env)).toBe(client);
  });

  it('allows http://localhost for a local Supabase stack', () => {
    expect(
      isSupabaseConfigured({
        VITE_SUPABASE_URL: 'http://localhost:54321',
        VITE_SUPABASE_ANON_KEY: 'local-anon-key',
      }),
    ).toBe(true);
  });
});
