/**
 * RxNorm / RxNav (U.S. National Library of Medicine).
 * Docs: https://lhncbc.nlm.nih.gov/RxNav/APIs/RxNormAPIs.html
 * US terminology: paracetamol is "acetaminophen" in the US.
 */
import { cached, fetchJson, providerCache, type TtlCache } from './http';
import {
  asArray,
  asRecord,
  asString,
  baseResult,
  dedupeResults,
  type MedicineDataProvider,
  type MedicineDetails,
  type MedicineSearchResult,
  type ProviderDeps,
} from './types';

export const NLM_ATTRIBUTION =
  'This product uses publicly available data from the U.S. National Library of Medicine (NLM), National Institutes of Health, Department of Health and Human Services; NLM is not responsible for the product and does not endorse or recommend this or any other product.';

const BASE = 'https://rxnav.nlm.nih.gov/REST';

export class RxNormProvider implements MedicineDataProvider {
  id = 'rxnorm' as const;
  name = 'RxNorm (NLM)';
  countryContext = 'United States';
  attribution = NLM_ATTRIBUTION;
  available = true;
  constructor(
    private deps: ProviderDeps = {},
    private cache: TtlCache = providerCache,
  ) {}
  private now = () => (this.deps.now ? this.deps.now() : new Date());

  private normalize(concept: Record<string, unknown>): MedicineSearchResult | null {
    const rxcui = asString(concept.rxcui);
    const name = asString(concept.name);
    if (!rxcui || !name) return null;
    const brandMatch = name.match(/\[([^\]]+)\]\s*$/);
    const tty = asString(concept.tty);
    return baseResult(
      {
        provider: this.id,
        providerName: this.name,
        providerId: rxcui,
        sourceUrl: `${BASE}/rxcui/${encodeURIComponent(rxcui)}/properties.json`,
        brandName: brandMatch ? brandMatch[1] : name,
        genericName: tty === 'IN' || tty === 'PIN' ? name : '',
        description: name,
        activeIngredients: tty === 'IN' || tty === 'PIN' ? [name] : [],
      },
      this.now,
    );
  }

  private async search(query: string, method: string): Promise<MedicineSearchResult[]> {
    const q = query.trim();
    if (!q) return [];
    return cached(this.cache, `${this.id}:${method}:${q.toLowerCase()}`, async () => {
      const data = asRecord(
        await fetchJson(`${BASE}/drugs.json?name=${encodeURIComponent(q)}`, this.deps),
      );
      const groups = asArray(asRecord(data?.drugGroup)?.conceptGroup);
      const results: MedicineSearchResult[] = [];
      for (const group of groups) {
        for (const concept of asArray(asRecord(group)?.conceptProperties)) {
          const rec = asRecord(concept);
          if (!rec) continue;
          const normalized = this.normalize({ ...rec, tty: rec.tty ?? asRecord(group)?.tty });
          if (normalized) results.push(normalized);
        }
      }
      return dedupeResults(results);
    });
  }

  searchByName(query: string) {
    return this.search(query, 'name');
  }
  /** /drugs?name= also resolves ingredient names to related drug concepts. */
  searchByIngredient(query: string) {
    return this.search(query, 'ingredient');
  }

  async getDetails(providerId: string): Promise<MedicineDetails> {
    return cached(this.cache, `${this.id}:details:${providerId}`, async () => {
      const data = asRecord(
        await fetchJson(
          `${BASE}/rxcui/${encodeURIComponent(providerId)}/properties.json`,
          this.deps,
        ),
      );
      const props = asRecord(data?.properties) ?? {};
      const name = asString(props.name) || providerId;
      let ingredients: string[];
      try {
        const related = asRecord(
          await fetchJson(
            `${BASE}/rxcui/${encodeURIComponent(providerId)}/related.json?tty=IN`,
            this.deps,
          ),
        );
        const groups = asArray(asRecord(related?.relatedGroup)?.conceptGroup);
        ingredients = groups.flatMap((g) =>
          asArray(asRecord(g)?.conceptProperties)
            .map((c) => asString(asRecord(c)?.name))
            .filter(Boolean),
        );
      } catch {
        ingredients = []; // ingredient lookup is best-effort, never invented
      }
      const brandMatch = name.match(/\[([^\]]+)\]\s*$/);
      return {
        ...baseResult(
          {
            provider: this.id,
            providerName: this.name,
            providerId,
            sourceUrl: `${BASE}/rxcui/${encodeURIComponent(providerId)}/properties.json`,
            brandName: brandMatch ? brandMatch[1] : name,
            description: name,
            activeIngredients: ingredients,
          },
          this.now,
        ),
        providerLabelSections: [],
      };
    });
  }
}
