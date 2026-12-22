/**
 * France — BDPM (Base de données publique des médicaments, ANSM / HAS /
 * UNCAM), via the compact local index built by
 * `scripts/build-bdpm-index.mjs` into `public/data/bdpm-fr.json`.
 *
 * Why a bundled index instead of a live API: BDPM publishes official
 * downloadable files (libre et gratuit, Licence Ouverte, monthly updates)
 * but no search API. The index (~4 MB raw, <1 MB gzipped) is fetched
 * lazily on first use, cached as a shared promise, and searched locally —
 * so name/ingredient/barcode queries never leave the device.
 * Download page: https://base-donnees-publique.medicaments.gouv.fr/telechargement
 *
 * Safety / honesty rules (same as every external provider):
 * - Records are French-market references, NOT Moroccan product
 *   information, and always `verificationStatus: "unverified"`.
 * - `warnings` / `storageInstructions` stay EMPTY: BDPM composition and
 *   presentation data is not a verified leaflet for the user's box.
 * - `strength` is never set separately — the BDPM dénomination already
 *   contains it (e.g. "DOLIPRANE 1000 mg, comprimé"); nothing is parsed
 *   out or inferred.
 * - `sourceUrl` is the official BDPM download page. No per-medicine BDPM
 *   page URL pattern is invented.
 * - Attribution mentions the source AND the data update date(s) from the
 *   index metadata, as the Licence Ouverte terms require.
 */
import { normalizeText, tokenize } from '../matching/normalize';
import { fetchJson } from './http';
import {
  asArray,
  asRecord,
  asString,
  baseResult,
  dedupeResults,
  ProviderError,
  type MedicineDataProvider,
  type MedicineDetails,
  type MedicineSearchResult,
  type ProviderDeps,
} from './types';

export const BDPM_DOWNLOAD_URL = 'https://base-donnees-publique.medicaments.gouv.fr/telechargement';
export const BDPM_PROVIDER_NAME = 'BDPM (ANSM) — France';

export interface BdpmDataDates {
  specialites: string | null;
  presentations: string | null;
  compositions: string | null;
}

export interface BdpmIndexMeta {
  source: string;
  sourceUrl: string;
  licence: string;
  generatedAt: string;
  dataDates: BdpmDataDates;
  counts: Record<string, number>;
  formatVersion: number;
}

export interface BdpmSubstance {
  name: string;
  /** Composition dosage text, e.g. "1000 mg / un comprimé". Not advice. */
  dosageText: string;
}

export interface BdpmPresentation {
  cip13: string;
  /** Derived: CIP13 is "34009" + CIP7 + check digit in BDPM data. */
  cip7: string;
  label: string;
  /** "<statut présentation> — <état commercialisation>", as published. */
  status: string;
}

export interface BdpmMedicine {
  cis: string;
  name: string;
  form: string;
  route: string;
  lab: string;
  substances: BdpmSubstance[];
  presentations: BdpmPresentation[];
}

export interface FrenchBdpmProviderOptions extends ProviderDeps {
  /** Injectable for tests / non-root deployments. */
  indexUrl?: string;
}

function defaultIndexUrl(): string {
  const base = import.meta.env?.BASE_URL ?? '/';
  return `${base.endsWith('/') ? base : `${base}/`}data/bdpm-fr.json`;
}

/** ISO yyyy-mm-dd -> dd/mm/yyyy for the French attribution text. */
function frDate(iso: string | null | undefined): string | null {
  const match = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : null;
}

/**
 * Licence Ouverte attribution: source + update date(s) are mandatory.
 * Without loaded metadata the date is honestly described as living in the
 * bundled index; once the index loads, the provider replaces its
 * `attribution` with the dated version.
 */
export function bdpmAttribution(meta?: BdpmIndexMeta | null): string {
  const specialites = frDate(meta?.dataDates.specialites);
  const compositions = frDate(meta?.dataDates.compositions);
  const presentations = frDate(meta?.dataDates.presentations);
  let dateText: string;
  if (specialites && presentations) {
    dateText =
      specialites === compositions
        ? `données mises à jour le ${specialites} (spécialités/compositions) et le ${presentations} (présentations)`
        : `données mises à jour le ${specialites} (spécialités)` +
          `${compositions ? `, le ${compositions} (compositions)` : ''} et le ${presentations} (présentations)`;
  } else if (specialites || presentations) {
    dateText = `données mises à jour le ${specialites ?? presentations}`;
  } else {
    dateText = "date de mise à jour des données indiquée dans l'index BDPM embarqué";
  }
  return (
    `Source : Base de données publique des médicaments (BDPM), ${BDPM_DOWNLOAD_URL} — ` +
    `${dateText}, réutilisées sous Licence Ouverte. ` +
    `Référence France uniquement : ce n'est pas une information sur un produit marocain, ` +
    `et cette mention ne confère aucun caractère officiel à la réutilisation.`
  );
}

interface LoadedIndex {
  meta: BdpmIndexMeta;
  medicines: BdpmMedicine[];
  byCis: Map<string, BdpmMedicine>;
  byCip13: Map<string, { medicine: BdpmMedicine; presentation: BdpmPresentation }>;
  byCip7: Map<string, { medicine: BdpmMedicine; presentation: BdpmPresentation }>;
  /** Accent-folded search haystacks, parallel to `medicines`. */
  normalizedNames: string[];
  normalizedSubstances: string[];
}

/**
 * Shared in-flight/loaded index promises, keyed by URL, so the scanner
 * and the search panel do not each download 4 MB. Failures are evicted so
 * a later call can retry. First caller's fetch options win.
 */
const indexCache = new Map<string, Promise<LoadedIndex>>();

/** Test/integration hook: forget every cached BDPM index. */
export function clearBdpmIndexCache(): void {
  indexCache.clear();
}

function dictValue(value: unknown, dict: string[]): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isInteger(value)) return dict[value] ?? '';
  return '';
}

function stringDict(value: unknown): string[] {
  return asArray(value).map((entry) => asString(entry));
}

function decodeIndex(raw: unknown): LoadedIndex {
  const root = asRecord(raw);
  const metaRaw = asRecord(root?.meta);
  const dictRaw = asRecord(root?.dict);
  if (!root || !metaRaw || !dictRaw || !Array.isArray(root.medicines)) {
    throw new ProviderError('parse', 'BDPM index is malformed (missing meta/dict/medicines).');
  }
  const datesRaw = asRecord(metaRaw.dataDates) ?? {};
  const countsRaw = asRecord(metaRaw.counts) ?? {};
  const meta: BdpmIndexMeta = {
    source: asString(metaRaw.source),
    sourceUrl: asString(metaRaw.sourceUrl) || BDPM_DOWNLOAD_URL,
    licence: asString(metaRaw.licence) || 'Licence Ouverte',
    generatedAt: asString(metaRaw.generatedAt),
    dataDates: {
      specialites: asString(datesRaw.specialites) || null,
      presentations: asString(datesRaw.presentations) || null,
      compositions: asString(datesRaw.compositions) || null,
    },
    counts: Object.fromEntries(
      Object.entries(countsRaw).filter(
        (entry): entry is [string, number] => typeof entry[1] === 'number',
      ),
    ),
    formatVersion: typeof metaRaw.formatVersion === 'number' ? metaRaw.formatVersion : 0,
  };
  const dict = {
    form: stringDict(dictRaw.form),
    route: stringDict(dictRaw.route),
    lab: stringDict(dictRaw.lab),
    status: stringDict(dictRaw.status),
    substance: stringDict(dictRaw.substance),
  };

  const medicines: BdpmMedicine[] = [];
  for (const row of root.medicines) {
    if (!Array.isArray(row)) continue;
    const [cisRaw, nameRaw, formRaw, routeRaw, labRaw, substancesRaw, presentationsRaw] = row;
    const cis = asString(cisRaw);
    const name = asString(nameRaw);
    if (!cis || !name) continue;
    const substances: BdpmSubstance[] = [];
    for (const entry of asArray(substancesRaw)) {
      if (!Array.isArray(entry)) continue;
      const substanceName = dictValue(entry[0], dict.substance);
      if (substanceName) substances.push({ name: substanceName, dosageText: asString(entry[1]) });
    }
    const presentations: BdpmPresentation[] = [];
    for (const entry of asArray(presentationsRaw)) {
      if (!Array.isArray(entry)) continue;
      const cip13 = asString(entry[0]);
      if (!/^\d{13}$/.test(cip13)) continue;
      presentations.push({
        cip13,
        cip7: cip13.slice(5, 12),
        label: asString(entry[1]),
        status: dictValue(entry[2], dict.status),
      });
    }
    medicines.push({
      cis,
      name,
      form: dictValue(formRaw, dict.form),
      route: dictValue(routeRaw, dict.route),
      lab: dictValue(labRaw, dict.lab),
      substances,
      presentations,
    });
  }
  if (medicines.length === 0) {
    throw new ProviderError('parse', 'BDPM index contains no usable medicines.');
  }

  const byCis = new Map<string, BdpmMedicine>();
  const byCip13 = new Map<string, { medicine: BdpmMedicine; presentation: BdpmPresentation }>();
  const byCip7 = new Map<string, { medicine: BdpmMedicine; presentation: BdpmPresentation }>();
  for (const medicine of medicines) {
    byCis.set(medicine.cis, medicine);
    for (const presentation of medicine.presentations) {
      byCip13.set(presentation.cip13, { medicine, presentation });
      byCip7.set(presentation.cip7, { medicine, presentation });
    }
  }
  return {
    meta,
    medicines,
    byCis,
    byCip13,
    byCip7,
    normalizedNames: medicines.map((m) => normalizeText(m.name)),
    normalizedSubstances: medicines.map((m) =>
      normalizeText(m.substances.map((s) => s.name).join(' ')),
    ),
  };
}

/**
 * Accent-insensitive token match: every query token must match a haystack
 * token exactly (3), as a prefix (2), or as a substring (1).
 * Returns -1 for no match; higher is better.
 */
function tokenScore(normalizedHaystack: string, queryTokens: string[]): number {
  if (!normalizedHaystack) return -1;
  const haystackTokens = normalizedHaystack.split(' ');
  let score = 0;
  for (const token of queryTokens) {
    let best = 0;
    for (const candidate of haystackTokens) {
      if (candidate === token) {
        best = 3;
        break;
      }
      if (candidate.startsWith(token)) best = Math.max(best, 2);
      else if (candidate.includes(token)) best = Math.max(best, 1);
    }
    if (best === 0) return -1;
    score += best;
  }
  if (normalizedHaystack.startsWith(queryTokens.join(' '))) score += 2;
  return score;
}

export class FrenchBdpmProvider implements MedicineDataProvider {
  id = 'france-bdpm' as const;
  name = BDPM_PROVIDER_NAME;
  countryContext = 'France';
  attribution = bdpmAttribution(null);
  available = true;

  constructor(private deps: FrenchBdpmProviderOptions = {}) {}
  private now = () => (this.deps.now ? this.deps.now() : new Date());
  private indexUrl = () => this.deps.indexUrl ?? defaultIndexUrl();

  private loadIndex(): Promise<LoadedIndex> {
    const url = this.indexUrl();
    const cached = indexCache.get(url);
    if (cached) return cached;
    const promise = (async (): Promise<LoadedIndex> => {
      let raw: unknown;
      try {
        raw = await fetchJson(url, {
          ...this.deps,
          // ~4 MB static index: the shared 8 s default is tight on mobile.
          timeoutMs: this.deps.timeoutMs ?? 20000,
        });
      } catch (error) {
        if (error instanceof ProviderError) {
          throw new ProviderError(error.kind, `BDPM index could not be loaded: ${error.message}`, {
            status: error.status,
            retryAfterSeconds: error.retryAfterSeconds,
          });
        }
        throw error;
      }
      const index = decodeIndex(raw);
      // Attribution must carry the update date once it is known.
      this.attribution = bdpmAttribution(index.meta);
      return index;
    })();
    indexCache.set(url, promise);
    // Never cache a failure: the next call retries the download.
    promise.catch(() => {
      if (indexCache.get(url) === promise) indexCache.delete(url);
    });
    return promise;
  }

  /** Index metadata (source, licence, update dates, counts) for the UI. */
  async indexMeta(): Promise<BdpmIndexMeta> {
    return (await this.loadIndex()).meta;
  }

  private retrievedAt(meta: BdpmIndexMeta): string {
    const generated = Date.parse(meta.generatedAt);
    return Number.isNaN(generated) ? this.now().toISOString() : new Date(generated).toISOString();
  }

  private normalize(
    index: LoadedIndex,
    medicine: BdpmMedicine,
    matched?: BdpmPresentation,
  ): MedicineSearchResult {
    const routeText = medicine.route
      .split(';')
      .map((r) => r.trim())
      .filter(Boolean)
      .join(', ');
    const description = matched
      ? `Présentation : ${matched.label} (CIP13 ${matched.cip13})` +
        `${matched.status ? ` · ${matched.status}` : ''}` +
        `${routeText ? ` · Voie : ${routeText}` : ''}`
      : `${medicine.presentations.length} présentation(s) BDPM` +
        `${routeText ? ` · Voie : ${routeText}` : ''}`;
    const substanceNames = [...new Set(medicine.substances.map((s) => s.name))];
    return baseResult(
      {
        provider: this.id,
        providerName: this.name,
        providerId: matched ? matched.cip13 : medicine.cis,
        sourceUrl: BDPM_DOWNLOAD_URL,
        sourceName: this.name,
        brandName: medicine.name,
        genericName: substanceNames.join(' + '),
        manufacturer: medicine.lab,
        activeIngredients: medicine.substances.map((s) =>
          s.dosageText ? `${s.name} — ${s.dosageText}` : s.name,
        ),
        form: medicine.form,
        // strength deliberately unset: the dénomination already contains it.
        ...(matched ? { barcode: matched.cip13 } : {}),
        description,
        retrievedAt: this.retrievedAt(index.meta),
        countryContext: 'France',
      },
      this.now,
    );
  }

  private async search(query: string, field: 'name' | 'ingredient') {
    const queryTokens = tokenize(query);
    if (queryTokens.length === 0) return [];
    const index = await this.loadIndex();
    const haystacks = field === 'name' ? index.normalizedNames : index.normalizedSubstances;
    const scored: { medicine: BdpmMedicine; score: number }[] = [];
    for (let i = 0; i < index.medicines.length; i++) {
      const score = tokenScore(haystacks[i], queryTokens);
      if (score >= 0) scored.push({ medicine: index.medicines[i], score });
    }
    scored.sort(
      (a, b) =>
        b.score - a.score ||
        a.medicine.name.length - b.medicine.name.length ||
        a.medicine.name.localeCompare(b.medicine.name),
    );
    return dedupeResults(scored.map(({ medicine }) => this.normalize(index, medicine)));
  }

  searchByName(query: string): Promise<MedicineSearchResult[]> {
    return this.search(query, 'name');
  }

  searchByIngredient(query: string): Promise<MedicineSearchResult[]> {
    return this.search(query, 'ingredient');
  }

  /**
   * Exact CIP13 (the EAN-13 printed on French boxes) or CIP7 lookup.
   * Unknown or non-CIP barcodes (e.g. a Moroccan EAN) return [] — absence
   * from BDPM says nothing about the product itself.
   */
  async searchByBarcode(barcode: string): Promise<MedicineSearchResult[]> {
    const code = barcode.replace(/[\s-]/g, '').trim();
    if (!/^\d{7}$/.test(code) && !/^\d{13}$/.test(code)) return [];
    const index = await this.loadIndex();
    const hit = code.length === 13 ? index.byCip13.get(code) : index.byCip7.get(code);
    return hit ? [this.normalize(index, hit.medicine, hit.presentation)] : [];
  }

  /** Accepts a CIS (8 digits), a CIP13, or a CIP7. */
  async getDetails(providerId: string): Promise<MedicineDetails> {
    const code = providerId.replace(/[\s-]/g, '').trim();
    const index = await this.loadIndex();
    const byCis = index.byCis.get(code);
    const hit = byCis
      ? { medicine: byCis, presentation: undefined }
      : (index.byCip13.get(code) ?? index.byCip7.get(code));
    if (!hit) {
      throw new ProviderError(
        'not_found',
        `"${providerId}" was not found in the BDPM (France) index. It may not be a French-market product.`,
      );
    }
    const { medicine, presentation: matched } = hit;
    const orderedPresentations = matched
      ? [matched, ...medicine.presentations.filter((p) => p.cip13 !== matched.cip13)]
      : medicine.presentations;
    const dataDates = [
      index.meta.dataDates.specialites,
      index.meta.dataDates.presentations,
      index.meta.dataDates.compositions,
    ].filter((d): d is string => Boolean(d));
    return {
      ...this.normalize(index, medicine, matched),
      publishedDate: dataDates.length > 0 ? dataDates.sort().at(-1) : undefined,
      providerLabelSections: [
        {
          title: 'Composition (substances actives)',
          text:
            medicine.substances.length > 0
              ? medicine.substances
                  .map((s) => `• ${s.name}${s.dosageText ? ` — ${s.dosageText}` : ''}`)
                  .join('\n')
              : "Non renseignée dans l'index BDPM.",
        },
        {
          title: 'Présentation(s)',
          text:
            orderedPresentations.length > 0
              ? orderedPresentations
                  .map(
                    (p) =>
                      `• CIP13 ${p.cip13} (CIP7 ${p.cip7}) — ${p.label}` +
                      `${p.status ? ` — ${p.status}` : ''}`,
                  )
                  .join('\n')
              : "Aucune présentation dans l'index BDPM (spécialité sans présentation déclarée).",
        },
        {
          title: 'Source et licence',
          text: `${bdpmAttribution(index.meta)}\nCode CIS : ${medicine.cis}.`,
        },
      ],
    };
  }
}
