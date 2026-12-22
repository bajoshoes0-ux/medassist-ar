/**
 * Shared HTTP + cache for external providers (PROMPT 14).
 * 8s timeout, typed errors, max 1 retry on transient network/5xx only,
 * never retry 429, 10-minute in-memory TTL cache (failures not cached).
 */
import { ProviderError, type ProviderDeps } from './types';

export const CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry {
  expiresAt: number;
  value: unknown;
}

export class TtlCache {
  private entries = new Map<string, CacheEntry>();
  constructor(private now: () => Date = () => new Date()) {}
  get<T>(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (this.now().getTime() >= entry.expiresAt) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value as T;
  }
  set(key: string, value: unknown): void {
    this.entries.set(key, { value, expiresAt: this.now().getTime() + CACHE_TTL_MS });
  }
  clear(): void {
    this.entries.clear();
  }
}

/** Shared cache across provider instances in the browser session. */
export const providerCache = new TtlCache();

export async function cached<T>(cache: TtlCache, key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get<T>(key);
  if (hit !== undefined) return hit;
  const value = await load(); // failures throw before caching
  cache.set(key, value);
  return value;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * GET JSON. Returns null only when `emptyOn404` and the provider answered
 * 404 (openFDA's "no matches" shape). Throws ProviderError otherwise.
 */
export async function fetchJson(
  url: string,
  deps: ProviderDeps = {},
  options: { emptyOn404?: boolean } = {},
): Promise<unknown> {
  const fetchFn = deps.fetchFn ?? globalThis.fetch;
  const sleep = deps.sleep ?? defaultSleep;
  const timeoutMs = deps.timeoutMs ?? 8000;
  let lastError: ProviderError | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) await sleep(400);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchFn(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After'));
        throw new ProviderError('rate_limit', 'Provider rate limit reached. Try again later.', {
          status: 429,
          retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
        });
      }
      if (response.status === 404 && options.emptyOn404) return null;
      if (!response.ok) {
        const err = new ProviderError('http', `Provider returned HTTP ${response.status}.`, {
          status: response.status,
        });
        if (response.status >= 500 && attempt === 0) {
          lastError = err;
          continue;
        }
        throw err;
      }
      try {
        return await response.json();
      } catch {
        throw new ProviderError('parse', 'Provider returned malformed JSON.');
      }
    } catch (error) {
      if (error instanceof ProviderError) {
        if (error.kind === 'http' && (error.status ?? 0) >= 500 && attempt === 0) {
          lastError = error;
          continue;
        }
        throw error; // 429 / parse / 4xx: never retry
      }
      const isAbort =
        error instanceof Error && (error.name === 'AbortError' || controller.signal.aborted);
      const err = new ProviderError(
        isAbort ? 'timeout' : 'network',
        isAbort ? 'Provider request timed out.' : 'Network error contacting provider.',
      );
      if (!isAbort && attempt === 0) {
        lastError = err;
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError ?? new ProviderError('network', 'Network error contacting provider.');
}
