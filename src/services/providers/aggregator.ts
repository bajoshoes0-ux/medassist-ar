/**
 * Aggregator: queries enabled providers in parallel, keeps results
 * grouped per provider (never merged cross-provider), and reports a
 * per-provider status so one failure never hides another's results.
 */
import { DailyMedProvider } from './dailymed';
import { FrenchBdpmProvider } from './france';
import { MoroccanProvider } from './moroccan';
import { OpenFdaProvider } from './openfda';
import { RxNormProvider } from './rxnorm';
import {
  ProviderError,
  type MedicineDataProvider,
  type MedicineSearchResult,
  type ProviderDeps,
} from './types';

export type ExternalSearchMode = 'name' | 'ingredient';

export interface ProviderSearchGroup {
  provider: MedicineDataProvider;
  ok: boolean;
  count: number;
  results: MedicineSearchResult[];
  error?: ProviderError;
}

/**
 * France (BDPM, local index) first — French packaging/terminology is the
 * closest reference for this app's users — then the US providers, with
 * the unavailable Morocco AMMPS stub last.
 */
export function defaultProviders(deps: ProviderDeps = {}): MedicineDataProvider[] {
  return [
    new FrenchBdpmProvider(deps),
    new RxNormProvider(deps),
    new OpenFdaProvider(deps),
    new DailyMedProvider(deps),
    new MoroccanProvider(),
  ];
}

export async function searchExternal(
  query: string,
  mode: ExternalSearchMode,
  providers: MedicineDataProvider[],
): Promise<ProviderSearchGroup[]> {
  const enabled = providers.filter((p) => p.available);
  const settled = await Promise.allSettled(
    enabled.map((p) => (mode === 'name' ? p.searchByName(query) : p.searchByIngredient(query))),
  );
  return settled.map((outcome, index) => {
    const provider = enabled[index];
    if (outcome.status === 'fulfilled') {
      return { provider, ok: true, count: outcome.value.length, results: outcome.value };
    }
    const error =
      outcome.reason instanceof ProviderError
        ? outcome.reason
        : new ProviderError('network', 'Provider search failed.');
    return { provider, ok: false, count: 0, results: [], error };
  });
}

/**
 * Exact barcode lookup across the providers that carry barcodes
 * (currently France BDPM CIP13/CIP7 only). Same grouped, never-merged
 * result shape as `searchExternal`; providers without `searchByBarcode`
 * are skipped entirely.
 */
export async function searchExternalByBarcode(
  barcode: string,
  providers: MedicineDataProvider[],
): Promise<ProviderSearchGroup[]> {
  const enabled = providers.filter((p) => p.available && p.searchByBarcode);
  const settled = await Promise.allSettled(enabled.map((p) => p.searchByBarcode!(barcode)));
  return settled.map((outcome, index) => {
    const provider = enabled[index];
    if (outcome.status === 'fulfilled') {
      return { provider, ok: true, count: outcome.value.length, results: outcome.value };
    }
    const error =
      outcome.reason instanceof ProviderError
        ? outcome.reason
        : new ProviderError('network', 'Provider barcode lookup failed.');
    return { provider, ok: false, count: 0, results: [], error };
  });
}
