/**
 * openFDA drug label endpoint (U.S. FDA).
 * Docs: https://open.fda.gov/apis/drug/label/ and
 * https://open.fda.gov/apis/authentication (optional free API key raises
 * the daily limit; works without one at lower limits).
 * Label sections dosage_and_administration / directions_for_use are
 * deliberately NEVER surfaced. Warnings etc. appear only as separate
 * provider label sections, never in normalized warnings/storage.
 */
import { cached, fetchJson, providerCache, type TtlCache } from './http';
import {
  asArray,
  asRecord,
  baseResult,
  dedupeResults,
  firstString,
  stringArray,
  ProviderError,
  type MedicineDataProvider,
  type MedicineDetails,
  type MedicineSearchResult,
  type ProviderDeps,
  type ProviderLabelSection,
} from './types';

export const OPENFDA_DISCLAIMER =
  'openFDA: Do not rely on openFDA to make decisions regarding medical care. Assume all results are unvalidated. Labeling is neither altered nor verified by FDA and may not be the labeling on currently distributed products.';

const BASE = 'https://api.fda.gov/drug/label.json';

/** Strip Lucene syntax characters so user text cannot inject query syntax. */
export function sanitizeFdaTerm(query: string): string {
  return query.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim();
}

const LABEL_SECTIONS: { field: string; title: string }[] = [
  { field: 'boxed_warning', title: 'Boxed warning' },
  { field: 'warnings', title: 'Warnings' },
  { field: 'warnings_and_cautions', title: 'Warnings and cautions' },
  { field: 'contraindications', title: 'Contraindications' },
  { field: 'adverse_reactions', title: 'Adverse reactions' },
  { field: 'storage_and_handling', title: 'Storage and handling' },
];
// Excluded on purpose: dosage_and_administration, directions_for_use,
// dosage_forms_and_strengths — this app never gives dosage advice.

export class OpenFdaProvider implements MedicineDataProvider {
  id = 'openfda' as const;
  name = 'openFDA (U.S. FDA)';
  countryContext = 'United States';
  attribution = OPENFDA_DISCLAIMER;
  available = true;
  constructor(
    private deps: ProviderDeps = {},
    private cache: TtlCache = providerCache,
    private apiKey: string = import.meta.env.VITE_OPENFDA_API_KEY ?? '',
  ) {}
  private now = () => (this.deps.now ? this.deps.now() : new Date());

  private url(search: string, limit: number): string {
    const params = new URLSearchParams();
    if (this.apiKey) params.set('api_key', this.apiKey); // before search, per docs
    params.set('search', search);
    params.set('limit', String(limit));
    return `${BASE}?${params.toString()}`;
  }

  private normalize(record: Record<string, unknown>): MedicineSearchResult | null {
    const openfda = asRecord(record.openfda) ?? {};
    const providerId = firstString(openfda.spl_set_id) || firstString(record.id);
    const brand = firstString(openfda.brand_name);
    const generic = firstString(openfda.generic_name);
    if (!providerId || (!brand && !generic)) return null;
    return baseResult(
      {
        provider: this.id,
        providerName: this.name,
        providerId,
        sourceUrl: this.url(`openfda.spl_set_id:"${providerId}"`, 1),
        brandName: brand || generic,
        genericName: generic,
        manufacturer: firstString(openfda.manufacturer_name),
        activeIngredients: stringArray(openfda.substance_name),
        form: firstString(openfda.dosage_form),
        barcode: firstString(openfda.product_ndc) || undefined,
      },
      this.now,
    );
  }

  private async search(search: string, cacheKey: string): Promise<MedicineSearchResult[]> {
    return cached(this.cache, cacheKey, async () => {
      const data = await fetchJson(this.url(search, 10), this.deps, { emptyOn404: true });
      if (data === null) return []; // openFDA 404 = no matches
      const results = asArray(asRecord(data)?.results)
        .map((r) => {
          const rec = asRecord(r);
          return rec ? this.normalize(rec) : null;
        })
        .filter((r): r is MedicineSearchResult => r !== null);
      return dedupeResults(results);
    });
  }

  searchByName(query: string) {
    const q = sanitizeFdaTerm(query);
    if (!q) return Promise.resolve([]);
    return this.search(
      `(openfda.brand_name:"${q}" OR openfda.generic_name:"${q}")`,
      `${this.id}:name:${q.toLowerCase()}`,
    );
  }
  searchByIngredient(query: string) {
    const q = sanitizeFdaTerm(query);
    if (!q) return Promise.resolve([]);
    return this.search(`openfda.substance_name:"${q}"`, `${this.id}:ingredient:${q.toLowerCase()}`);
  }

  async getDetails(providerId: string): Promise<MedicineDetails> {
    return cached(this.cache, `${this.id}:details:${providerId}`, async () => {
      const data = await fetchJson(
        this.url(`openfda.spl_set_id:"${sanitizeFdaTerm(providerId)}"`, 1),
        this.deps,
        { emptyOn404: true },
      );
      const record = asRecord(asArray(asRecord(data)?.results)[0]);
      const normalized = record ? this.normalize(record) : null;
      if (!record || !normalized) {
        throw new ProviderError('http', 'openFDA label not found for this record.', {
          status: 404,
        });
      }
      const sections: ProviderLabelSection[] = [];
      for (const { field, title } of LABEL_SECTIONS) {
        const text = stringArray(record[field]).join('\n').trim();
        if (text) sections.push({ title, text: text.slice(0, 2000) });
      }
      return { ...normalized, providerLabelSections: sections };
    });
  }
}
