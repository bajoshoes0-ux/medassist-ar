import { beforeEach, describe, expect, it, vi } from 'vitest';

import { defaultProviders, searchExternalByBarcode } from './aggregator';
import { BDPM_DOWNLOAD_URL, clearBdpmIndexCache, FrenchBdpmProvider } from './france';
import { MoroccanProvider } from './moroccan';
import { ProviderError } from './types';

const now = () => new Date('2026-12-22T10:00:00Z');
const noSleep = async () => {};

/**
 * Small fixture in the exact tuple encoding of
 * scripts/build-bdpm-index.mjs (formatVersion 1). The DOLIPRANE row uses
 * real BDPM values verified 2026-12-22; the other rows are synthetic.
 */
const fixtureIndex = {
  meta: {
    source: 'Base de données publique des médicaments (BDPM) — ANSM / HAS / UNCAM',
    sourceUrl: BDPM_DOWNLOAD_URL,
    licence: 'Licence Ouverte',
    generatedAt: '2026-12-22T19:08:00.000Z',
    dataDates: {
      specialites: '2026-11-30',
      presentations: '2026-12-22',
      compositions: '2026-11-30',
    },
    counts: { medicines: 3, presentationsInIndex: 2 },
    formatVersion: 1,
  },
  dict: {
    form: ['comprimé', 'comprimé pelliculé'],
    route: ['orale'],
    lab: ['OPELLA HEALTHCARE FRANCE'],
    status: ['Présentation active — Déclaration de commercialisation'],
    substance: ['PARACÉTAMOL', 'CÉTIRIZINE'],
  },
  medicines: [
    [
      '60234100',
      'DOLIPRANE 1000 mg, comprimé',
      0,
      0,
      0,
      [[0, '1000 mg / un comprimé']],
      [
        ['3400935955838', 'plaquette(s) thermoformée(s) PVC-aluminium de 8 comprimé(s)', 0],
        ['3400956369553', 'plaquette(s) thermoformée(s) PVC-aluminium de 100 comprimé(s)', 0],
      ],
    ],
    [
      '60000001',
      'MÉDICAMENT TEST 10 mg, comprimé pelliculé',
      1,
      0,
      'LABORATOIRE TEST', // plain string in place of a dict index is accepted
      [[1, '10 mg / un comprimé']],
      [],
    ],
    ['60000002', 'DOLIPRANE 500 mg, comprimé', 0, 0, 0, [[0, '500 mg / un comprimé']], []],
  ],
};

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => null },
    json: async () => body,
  } as unknown as Response;
}

let urlCounter = 0;
function makeProvider(fetchFn: typeof fetch) {
  urlCounter++;
  return new FrenchBdpmProvider({
    fetchFn,
    now,
    sleep: noSleep,
    indexUrl: `/data/bdpm-fr-test-${urlCounter}.json`,
  });
}
function fixtureProvider() {
  const fetchFn = vi.fn(async () => jsonResponse(fixtureIndex));
  return { provider: makeProvider(fetchFn as unknown as typeof fetch), fetchFn };
}

beforeEach(() => {
  clearBdpmIndexCache();
});

describe('FrenchBdpmProvider barcode lookup', () => {
  it('exact CIP13 returns the matched presentation, safety-normalized', async () => {
    const { provider, fetchFn } = fixtureProvider();
    const results = await provider.searchByBarcode('3400935955838');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      provider: 'france-bdpm',
      providerName: 'BDPM (ANSM) — France',
      providerId: '3400935955838',
      brandName: 'DOLIPRANE 1000 mg, comprimé',
      genericName: 'PARACÉTAMOL',
      manufacturer: 'OPELLA HEALTHCARE FRANCE',
      form: 'comprimé',
      barcode: '3400935955838',
      countryContext: 'France',
      verificationStatus: 'unverified',
      warnings: [],
      storageInstructions: [],
      sourceUrl: BDPM_DOWNLOAD_URL,
      retrievedAt: '2026-12-22T19:08:00.000Z',
    });
    // Strength is in the dénomination; it is never parsed out/inferred.
    expect(results[0].strength).toBeUndefined();
    expect(results[0].activeIngredients).toEqual(['PARACÉTAMOL — 1000 mg / un comprimé']);
    expect(results[0].description).toContain(
      'plaquette(s) thermoformée(s) PVC-aluminium de 8 comprimé(s)',
    );
    expect(results[0].description).toContain('CIP13 3400935955838');
  });

  it('CIP7 lookup and separator-tolerant input', async () => {
    const { provider } = fixtureProvider();
    const byCip7 = await provider.searchByBarcode('3595583');
    expect(byCip7[0]?.barcode).toBe('3400935955838');
    const spaced = await provider.searchByBarcode('34009 3595583 8');
    expect(spaced[0]?.brandName).toBe('DOLIPRANE 1000 mg, comprimé');
  });

  it('unknown or non-CIP barcode returns [] (absence says nothing)', async () => {
    const { provider } = fixtureProvider();
    expect(await provider.searchByBarcode('6111234567890')).toEqual([]);
    expect(await provider.searchByBarcode('1234567')).toEqual([]);
    expect(await provider.searchByBarcode('not-a-barcode')).toEqual([]);
    expect(await provider.searchByBarcode('')).toEqual([]);
  });
});

describe('FrenchBdpmProvider name/ingredient search', () => {
  it('accent-insensitive token name search, best match first', async () => {
    const { provider } = fixtureProvider();
    const accented = await provider.searchByName('medicament test');
    expect(accented.map((r) => r.brandName)).toEqual(['MÉDICAMENT TEST 10 mg, comprimé pelliculé']);
    const doliprane = await provider.searchByName('Doliprane 1000');
    expect(doliprane[0]?.brandName).toBe('DOLIPRANE 1000 mg, comprimé');
    expect(doliprane[0]?.providerId).toBe('60234100'); // CIS when no presentation matched
    expect(doliprane[0]?.barcode).toBeUndefined();
    expect(await provider.searchByName('doliprane 9999')).toEqual([]);
  });

  it('ingredient search folds accents on both sides', async () => {
    const { provider } = fixtureProvider();
    const paracetamol = await provider.searchByIngredient('paracetamol');
    expect(paracetamol.map((r) => r.brandName)).toContain('DOLIPRANE 1000 mg, comprimé');
    const cetirizine = await provider.searchByIngredient('cétirizine');
    expect(cetirizine).toHaveLength(1);
    expect(cetirizine[0].genericName).toBe('CÉTIRIZINE');
  });

  it('blank query returns [] without downloading the index', async () => {
    const { provider, fetchFn } = fixtureProvider();
    expect(await provider.searchByName('  ')).toEqual([]);
    expect(await provider.searchByIngredient('')).toEqual([]);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe('FrenchBdpmProvider details + attribution', () => {
  it('getDetails by CIS, CIP13 and CIP7; sections carry source + dates', async () => {
    const { provider } = fixtureProvider();
    const byCis = await provider.getDetails('60234100');
    expect(byCis.brandName).toBe('DOLIPRANE 1000 mg, comprimé');
    expect(byCis.barcode).toBeUndefined();
    expect(byCis.publishedDate).toBe('2026-12-22');
    expect(byCis.warnings).toEqual([]);
    expect(byCis.storageInstructions).toEqual([]);
    const titles = byCis.providerLabelSections.map((s) => s.title);
    expect(titles).toEqual([
      'Composition (substances actives)',
      'Présentation(s)',
      'Source et licence',
    ]);
    const allText = byCis.providerLabelSections.map((s) => s.text).join('\n');
    expect(allText).toContain('PARACÉTAMOL — 1000 mg / un comprimé');
    expect(allText).toContain('CIP13 3400935955838 (CIP7 3595583)');
    expect(allText).toContain('Licence Ouverte');
    expect(allText).toContain('30/11/2026');
    expect(allText).toContain('22/12/2026');
    expect(allText).toContain('Code CIS : 60234100');

    const byCip13 = await provider.getDetails('3400956369553');
    expect(byCip13.barcode).toBe('3400956369553');
    // Matched presentation is listed first.
    const presentations = byCip13.providerLabelSections[1].text;
    expect(presentations.indexOf('3400956369553')).toBeLessThan(
      presentations.indexOf('3400935955838'),
    );
    const byCip7 = await provider.getDetails('3595583');
    expect(byCip7.barcode).toBe('3400935955838');
  });

  it('unknown id rejects with typed not_found error', async () => {
    const { provider } = fixtureProvider();
    await expect(provider.getDetails('99999999')).rejects.toMatchObject({ kind: 'not_found' });
    await expect(provider.getDetails('99999999')).rejects.toBeInstanceOf(ProviderError);
  });

  it('attribution gains the update dates once the index is loaded', async () => {
    const { provider } = fixtureProvider();
    expect(provider.attribution).toContain('Licence Ouverte');
    expect(provider.attribution).toContain('pas une information sur un produit marocain');
    const meta = await provider.indexMeta();
    expect(meta.dataDates.presentations).toBe('2026-12-22');
    expect(provider.attribution).toContain('30/11/2026');
    expect(provider.attribution).toContain('22/12/2026');
    expect(provider.attribution).toContain(BDPM_DOWNLOAD_URL);
  });
});

describe('FrenchBdpmProvider index loading', () => {
  it('index is fetched once and cached across searches', async () => {
    const { provider, fetchFn } = fixtureProvider();
    await provider.searchByName('doliprane');
    await provider.searchByBarcode('3400935955838');
    await provider.getDetails('60234100');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('fetch failure is a typed error and is not cached (retry works)', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockResolvedValueOnce(jsonResponse(fixtureIndex));
    const provider = makeProvider(fetchFn as unknown as typeof fetch);
    await expect(provider.searchByName('doliprane')).rejects.toMatchObject({
      kind: 'http',
      status: 500,
    });
    const results = await provider.searchByName('doliprane');
    expect(results.length).toBeGreaterThan(0);
    expect(fetchFn).toHaveBeenCalledTimes(3); // 5xx retried once, then fresh attempt
  });

  it('malformed index is a typed parse error', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ nope: true }));
    const provider = makeProvider(fetchFn as unknown as typeof fetch);
    await expect(provider.searchByBarcode('3400935955838')).rejects.toMatchObject({
      kind: 'parse',
    });
  });
});

describe('aggregator with France BDPM', () => {
  it('defaultProviders: France first, US next, Morocco stub last', () => {
    expect(defaultProviders().map((p) => p.id)).toEqual([
      'france-bdpm',
      'rxnorm',
      'openfda',
      'dailymed',
      'morocco-ammps',
    ]);
  });

  it('searchExternalByBarcode only queries barcode-capable providers', async () => {
    const { provider } = fixtureProvider();
    const groups = await searchExternalByBarcode('3400935955838', [
      provider,
      new MoroccanProvider(),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({ ok: true, count: 1 });
    expect(groups[0].results[0].provider).toBe('france-bdpm');
  });
});
