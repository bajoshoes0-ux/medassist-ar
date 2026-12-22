/**
 * External medicine data providers (PROMPT 14).
 *
 * Safety rules encoded here:
 * - Every external record is `verificationStatus: "unverified"` — an API
 *   returning a record is NOT verification for the user's product.
 * - `warnings` / `storageInstructions` stay EMPTY on normalized records.
 *   Provider text, when shown at all, lives separately in
 *   `providerLabelSections`, labelled as unverified provider text.
 * - Dosage/administration/directions sections are never surfaced.
 * - Missing fields stay missing (empty string / absent), never inferred.
 * - Results are never merged across providers.
 */
import type { Medicine } from '../../types/medicine';

export type ProviderId = 'france-bdpm' | 'rxnorm' | 'openfda' | 'dailymed' | 'morocco-ammps';

export interface ProviderLabelSection {
  title: string;
  text: string;
}

export interface MedicineSearchResult extends Medicine {
  provider: ProviderId;
  providerName: string;
  providerId: string;
  sourceUrl: string;
  /** ISO timestamp of retrieval. */
  retrievedAt: string;
  /** e.g. "United States" — external data is not Moroccan product info. */
  countryContext: string;
  verificationStatus: 'unverified';
}

export interface MedicineDetails extends MedicineSearchResult {
  providerLabelSections: ProviderLabelSection[];
  publishedDate?: string;
}

export interface MedicineDataProvider {
  id: ProviderId;
  name: string;
  countryContext: string;
  attribution: string;
  available: boolean;
  /** Why unavailable (Morocco stub), shown in UI. */
  unavailableReason?: string;
  /** Manual-check link when unavailable (AMMPS search). */
  manualSearchUrl?: string;
  searchByName(query: string): Promise<MedicineSearchResult[]>;
  searchByIngredient(query: string): Promise<MedicineSearchResult[]>;
  /**
   * Exact packaging-barcode lookup, when the provider's data carries
   * barcodes (France BDPM: CIP13, also CIP7). Optional: US providers and
   * the Morocco stub do not implement it. Unknown barcode => empty array.
   */
  searchByBarcode?(barcode: string): Promise<MedicineSearchResult[]>;
  getDetails(providerId: string): Promise<MedicineDetails>;
}

export type ProviderErrorKind =
  'network' | 'timeout' | 'http' | 'rate_limit' | 'parse' | 'unavailable' | 'not_found';

export class ProviderError extends Error {
  readonly kind: ProviderErrorKind;
  readonly status?: number;
  readonly retryAfterSeconds?: number;
  constructor(
    kind: ProviderErrorKind,
    message: string,
    options?: { status?: number; retryAfterSeconds?: number },
  ) {
    super(message);
    this.name = 'ProviderError';
    this.kind = kind;
    this.status = options?.status;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

/** Injectable dependencies so tests never touch the live network. */
export interface ProviderDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
}

export const MAX_RESULTS = 10;

export function baseResult(
  partial: Partial<MedicineSearchResult> &
    Pick<MedicineSearchResult, 'provider' | 'providerName' | 'providerId' | 'sourceUrl'>,
  now: () => Date,
): MedicineSearchResult {
  return {
    id: `${partial.provider}:${partial.providerId}`,
    brandName: '',
    genericName: '',
    manufacturer: '',
    activeIngredients: [],
    form: '',
    warnings: [],
    storageInstructions: [],
    sourceName: partial.providerName,
    retrievedAt: now().toISOString(),
    countryContext: 'United States',
    ...partial,
    verificationStatus: 'unverified',
  };
}

export function dedupeResults(results: MedicineSearchResult[]): MedicineSearchResult[] {
  const seen = new Set<string>();
  return results
    .filter((r) => {
      const key = `${r.provider}:${r.providerId}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_RESULTS);
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
export function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}
export function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}
export function firstString(value: unknown): string {
  return asString(asArray(value)[0]) || asString(value);
}
export function stringArray(value: unknown): string[] {
  return asArray(value).filter((v): v is string => typeof v === 'string' && v.trim() !== '');
}
