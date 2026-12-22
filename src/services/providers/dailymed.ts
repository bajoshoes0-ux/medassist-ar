/**
 * DailyMed (U.S. National Library of Medicine) SPL web services v2.
 * Docs: https://dailymed.nlm.nih.gov/dailymed/app-support-web-services.cfm
 * Current US Structured Product Labels. No auth documented; be polite
 * (small pagesize + cache). Details extract title/labeler/date
 * defensively — the raw SPL document is never dumped into the UI.
 */
import { cached, fetchJson, providerCache, type TtlCache } from './http';
import { NLM_ATTRIBUTION } from './rxnorm';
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

const BASE = 'https://dailymed.nlm.nih.gov/dailymed/services/v2';

export class DailyMedProvider implements MedicineDataProvider {
  id = 'dailymed' as const;
  name = 'DailyMed (NLM)';
  countryContext = 'United States';
  attribution = NLM_ATTRIBUTION;
  available = true;
  constructor(
    private deps: ProviderDeps = {},
    private cache: TtlCache = providerCache,
  ) {}
  private now = () => (this.deps.now ? this.deps.now() : new Date());

  private normalize(item: Record<string, unknown>): MedicineSearchResult | null {
    const setid = asString(item.setid);
    const title = asString(item.title);
    if (!setid || !title) return null;
    const labeler = title.match(/\[([^\]]+)\]\s*$/);
    return baseResult(
      {
        provider: this.id,
        providerName: this.name,
        providerId: setid,
        sourceUrl: `${BASE}/spls/${encodeURIComponent(setid)}.json`,
        brandName: labeler ? title.slice(0, labeler.index).trim() : title,
        manufacturer: labeler ? labeler[1] : '',
        description: asString(item.published_date)
          ? `US label published ${asString(item.published_date)}`
          : undefined,
      },
      this.now,
    );
  }

  private async search(query: string, nameType: 'both' | 'generic', method: string) {
    const q = query.trim();
    if (!q) return [];
    return cached(this.cache, `${this.id}:${method}:${q.toLowerCase()}`, async () => {
      const params = new URLSearchParams({
        drug_name: q,
        name_type: nameType,
        pagesize: '10',
      });
      const data = asRecord(await fetchJson(`${BASE}/spls.json?${params.toString()}`, this.deps));
      const results = asArray(data?.data)
        .map((item) => {
          const rec = asRecord(item);
          return rec ? this.normalize(rec) : null;
        })
        .filter((r): r is MedicineSearchResult => r !== null);
      return dedupeResults(results);
    });
  }

  searchByName(query: string) {
    return this.search(query, 'both', 'name');
  }
  searchByIngredient(query: string) {
    return this.search(query, 'generic', 'ingredient');
  }

  async getDetails(providerId: string): Promise<MedicineDetails> {
    return cached(this.cache, `${this.id}:details:${providerId}`, async () => {
      const raw = await fetchJson(`${BASE}/spls/${encodeURIComponent(providerId)}.json`, this.deps);
      // SPL JSON shape is large/nested; extract defensively, never dump raw.
      const root = asRecord(raw) ?? {};
      const data = asRecord(root.data) ?? root;
      const title = asString(data.title) || asString(root.title) || `DailyMed label ${providerId}`;
      const labeler =
        asString(data.labeler) ||
        asString(asRecord(data.labeler)?.name) ||
        (title.match(/\[([^\]]+)\]\s*$/)?.[1] ?? '');
      const published = asString(data.published_date) || asString(root.published_date) || undefined;
      return {
        ...baseResult(
          {
            provider: this.id,
            providerName: this.name,
            providerId,
            sourceUrl: `${BASE}/spls/${encodeURIComponent(providerId)}.json`,
            brandName: title.replace(/\s*\[[^\]]+\]\s*$/, '').trim() || title,
            manufacturer: labeler,
            description: published ? `US label published ${published}` : undefined,
          },
          this.now,
        ),
        providerLabelSections: [],
        publishedDate: published,
      };
    });
  }
}
