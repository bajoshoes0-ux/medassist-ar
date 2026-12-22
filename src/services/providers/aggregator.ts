/**
 * Aggregator: queries enabled providers in parallel, keeps results
 * grouped per provider (never merged cross-provider), and reports a
 * per-provider status so one failure never hides another's results.
 */
import { DailyMedProvider } from './dailymed';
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

export function defaultProviders(deps: ProviderDeps = {}): MedicineDataProvider[] {
  return [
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
