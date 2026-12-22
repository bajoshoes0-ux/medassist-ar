import { describe, expect, it, vi } from 'vitest';

import { searchExternal } from './aggregator';
import { DailyMedProvider } from './dailymed';
import { TtlCache } from './http';
import { MoroccanProvider } from './moroccan';
import { OpenFdaProvider, sanitizeFdaTerm } from './openfda';
import { RxNormProvider } from './rxnorm';
import { ProviderError, type MedicineDataProvider } from './types';

const now = () => new Date('2026-12-22T10:00:00Z');
const noSleep = async () => {};

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => headers[name] ?? null },
    json: async () => body,
  } as unknown as Response;
}
function fetchReturning(body: unknown, status = 200, headers?: Record<string, string>) {
  return vi.fn<(url: unknown) => Promise<Response>>(async () =>
    jsonResponse(body, status, headers),
  );
}

const rxFixture = {
  drugGroup: {
    name: null,
    conceptGroup: [
      { tty: 'BPCK' },
      {
        tty: 'SBD',
        conceptProperties: [
          { rxcui: '153008', name: 'ibuprofen 200 MG Oral Tablet [Advil]', tty: 'SBD' },
          { rxcui: '153008', name: 'ibuprofen 200 MG Oral Tablet [Advil]', tty: 'SBD' },
          { rxcui: '', name: 'broken' },
        ],
      },
      { tty: 'IN', conceptProperties: [{ rxcui: '5640', name: 'ibuprofen', tty: 'IN' }] },
    ],
  },
};

const fdaFixture = {
  meta: { disclaimer: 'Do not rely on openFDA…' },
  results: [
    {
      id: 'label-1',
      warnings: ['Stomach bleeding warning text'],
      dosage_and_administration: ['Take 1 tablet every 4 hours'],
      directions_for_use: ['Directions text'],
      storage_and_handling: ['Store at room temperature'],
      openfda: {
        brand_name: ['Advil'],
        generic_name: ['IBUPROFEN'],
        manufacturer_name: ['Example Labs'],
        substance_name: ['IBUPROFEN'],
        dosage_form: ['TABLET'],
        spl_set_id: ['set-1'],
        product_ndc: ['0001-0001'],
      },
    },
    { id: 'label-2', openfda: { spl_set_id: ['set-2'] } },
  ],
};

const dailyFixture = {
  data: [
    {
      spl_version: 5,
      published_date: 'Dec 21, 2026',
      title: 'IBUPROFEN TABLET [RETAIL BUSINESS SERVICES, LLC]',
      setid: '04115ec1-ef31-1746-e063-6394a90a0a52',
    },
  ],
  metadata: { total_elements: 1521 },
};

describe('RxNormProvider', () => {
  it('normalizes, dedupes, skips broken, unverified + empty warnings', async () => {
    const fetchFn = fetchReturning(rxFixture);
    const provider = new RxNormProvider({ fetchFn, now, sleep: noSleep }, new TtlCache(now));
    const results = await provider.searchByName('ibuprofen');
    expect(fetchFn.mock.calls[0][0]).toContain('/drugs.json?name=ibuprofen');
    expect(results).toHaveLength(2);
    expect(results[0]).toMatchObject({
      brandName: 'Advil',
      provider: 'rxnorm',
      providerId: '153008',
      countryContext: 'United States',
      verificationStatus: 'unverified',
      warnings: [],
      storageInstructions: [],
      retrievedAt: '2026-12-22T10:00:00.000Z',
    });
    expect(results[1].activeIngredients).toEqual(['ibuprofen']);
  });

  it('empty and missing shapes yield []', async () => {
    const provider = new RxNormProvider(
      { fetchFn: fetchReturning({ drugGroup: {} }), now, sleep: noSleep },
      new TtlCache(now),
    );
    expect(await provider.searchByIngredient('zzz')).toEqual([]);
    expect(await provider.searchByName('  ')).toEqual([]);
  });

  it('getDetails adds related ingredients', async () => {
    const fetchFn = vi.fn(async (url: string) =>
      url.includes('related')
        ? jsonResponse({
            relatedGroup: {
              conceptGroup: [
                { tty: 'IN', conceptProperties: [{ rxcui: '5640', name: 'ibuprofen' }] },
              ],
            },
          })
        : jsonResponse({ properties: { rxcui: '153008', name: 'ibuprofen 200 MG [Advil]' } }),
    );
    const provider = new RxNormProvider(
      { fetchFn: fetchFn as unknown as typeof fetch, now, sleep: noSleep },
      new TtlCache(now),
    );
    const details = await provider.getDetails('153008');
    expect(details.activeIngredients).toEqual(['ibuprofen']);
    expect(details.providerLabelSections).toEqual([]);
  });
});

describe('OpenFdaProvider', () => {
  it('normalizes harmonized fields, drops nameless records', async () => {
    const fetchFn = fetchReturning(fdaFixture);
    const provider = new OpenFdaProvider({ fetchFn, now, sleep: noSleep }, new TtlCache(now), '');
    const results = await provider.searchByName('ibuprofen');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({
      brandName: 'Advil',
      genericName: 'IBUPROFEN',
      manufacturer: 'Example Labs',
      form: 'TABLET',
      verificationStatus: 'unverified',
      warnings: [],
    });
    expect(decodeURIComponent(String(fetchFn.mock.calls[0][0]))).toContain(
      'openfda.brand_name:"ibuprofen"',
    );
  });

  it('ingredient search, api_key first, sanitization', async () => {
    const fetchFn = fetchReturning({ results: [] });
    const provider = new OpenFdaProvider(
      { fetchFn, now, sleep: noSleep },
      new TtlCache(now),
      'KEY123',
    );
    await provider.searchByIngredient('ibu"pro\\fen');
    const url = String(fetchFn.mock.calls[0][0]);
    expect(url.indexOf('api_key=KEY123')).toBeLessThan(url.indexOf('search='));
    expect(decodeURIComponent(url.replaceAll('+', ' '))).toContain(
      'openfda.substance_name:"ibu pro fen"',
    );
    expect(sanitizeFdaTerm('a"b')).toBe('a b');
  });

  it('404 with error body is empty, not an error', async () => {
    const provider = new OpenFdaProvider(
      {
        fetchFn: fetchReturning({ error: { code: 'NOT_FOUND' } }, 404),
        now,
        sleep: noSleep,
      },
      new TtlCache(now),
      '',
    );
    expect(await provider.searchByName('nothingmatches')).toEqual([]);
  });

  it('details: label sections separate, dosage/directions excluded', async () => {
    const provider = new OpenFdaProvider(
      { fetchFn: fetchReturning(fdaFixture), now, sleep: noSleep },
      new TtlCache(now),
      '',
    );
    const details = await provider.getDetails('set-1');
    const titles = details.providerLabelSections.map((s) => s.title);
    expect(titles).toContain('Warnings');
    expect(titles).toContain('Storage and handling');
    const allText = details.providerLabelSections.map((s) => s.text).join(' ');
    expect(allText).not.toContain('every 4 hours');
    expect(allText).not.toContain('Directions text');
    expect(details.warnings).toEqual([]);
    expect(details.storageInstructions).toEqual([]);
  });
});

describe('DailyMedProvider', () => {
  it('normalizes spls list with labeler extraction', async () => {
    const fetchFn = fetchReturning(dailyFixture);
    const provider = new DailyMedProvider({ fetchFn, now, sleep: noSleep }, new TtlCache(now));
    const results = await provider.searchByName('ibuprofen');
    expect(String(fetchFn.mock.calls[0][0])).toContain('name_type=both');
    expect(results[0]).toMatchObject({
      brandName: 'IBUPROFEN TABLET',
      manufacturer: 'RETAIL BUSINESS SERVICES, LLC',
      verificationStatus: 'unverified',
    });
    await provider.searchByIngredient('ibuprofen');
    expect(String(fetchFn.mock.calls[1][0])).toContain('name_type=generic');
  });

  it('details extract defensively without dumping raw SPL', async () => {
    const provider = new DailyMedProvider(
      {
        fetchFn: fetchReturning({
          data: { title: 'IBUPROFEN TABLET [ACME]', published_date: 'Dec 21, 2026', huge: 'x' },
        }),
        now,
        sleep: noSleep,
      },
      new TtlCache(now),
    );
    const details = await provider.getDetails('set-9');
    expect(details.brandName).toBe('IBUPROFEN TABLET');
    expect(details.manufacturer).toBe('ACME');
    expect(details.publishedDate).toBe('Dec 21, 2026');
    expect(details.providerLabelSections).toEqual([]);
  });
});

describe('MoroccanProvider', () => {
  it('is unavailable with AMMPS manual link and typed errors', async () => {
    const provider: MedicineDataProvider = new MoroccanProvider();
    expect(provider.available).toBe(false);
    expect(provider.manualSearchUrl).toBe('https://ammps.gov.ma/recherche-medicaments');
    await expect(provider.searchByName('paracetamol')).rejects.toMatchObject({
      kind: 'unavailable',
    });
    await expect(provider.getDetails('x')).rejects.toBeInstanceOf(ProviderError);
  });
});

describe('HTTP reliability + cache', () => {
  it('429 is rate_limit with Retry-After and never retried', async () => {
    const fetchFn = fetchReturning({}, 429, { 'Retry-After': '30' });
    const provider = new RxNormProvider({ fetchFn, now, sleep: noSleep }, new TtlCache(now));
    await expect(provider.searchByName('ibuprofen')).rejects.toMatchObject({
      kind: 'rate_limit',
      retryAfterSeconds: 30,
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('5xx retried once then succeeds; http error typed', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 503))
      .mockResolvedValueOnce(jsonResponse(rxFixture));
    const provider = new RxNormProvider(
      { fetchFn: fetchFn as unknown as typeof fetch, now, sleep: noSleep },
      new TtlCache(now),
    );
    expect(await provider.searchByName('ibuprofen')).toHaveLength(2);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('network failure retried once; malformed JSON is parse error', async () => {
    const failing = vi.fn(async () => {
      throw new TypeError('offline');
    });
    const p1 = new RxNormProvider(
      { fetchFn: failing as unknown as typeof fetch, now, sleep: noSleep },
      new TtlCache(now),
    );
    await expect(p1.searchByName('x')).rejects.toMatchObject({ kind: 'network' });
    expect(failing).toHaveBeenCalledTimes(2);

    const badJson = vi.fn(
      async () =>
        ({
          ok: true,
          status: 200,
          headers: { get: () => null },
          json: async () => {
            throw new SyntaxError('bad');
          },
        }) as unknown as Response,
    );
    const p2 = new RxNormProvider(
      { fetchFn: badJson as unknown as typeof fetch, now, sleep: noSleep },
      new TtlCache(now),
    );
    await expect(p2.searchByName('x')).rejects.toMatchObject({ kind: 'parse' });
  });

  it('timeout aborts with typed error', async () => {
    const hanging = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
          });
        }),
    );
    const provider = new RxNormProvider(
      { fetchFn: hanging as unknown as typeof fetch, now, sleep: noSleep, timeoutMs: 10 },
      new TtlCache(now),
    );
    await expect(provider.searchByName('x')).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('cache hit, expiry, failures not cached', async () => {
    let clock = new Date('2026-12-22T10:00:00Z');
    const cache = new TtlCache(() => clock);
    const fetchFn = fetchReturning(rxFixture);
    const provider = new RxNormProvider({ fetchFn, now: () => clock, sleep: noSleep }, cache);
    await provider.searchByName('ibuprofen');
    await provider.searchByName('Ibuprofen');
    expect(fetchFn).toHaveBeenCalledTimes(1);
    clock = new Date(clock.getTime() + 11 * 60 * 1000);
    await provider.searchByName('ibuprofen');
    expect(fetchFn).toHaveBeenCalledTimes(2);

    const failing = fetchReturning({}, 500);
    const p2 = new RxNormProvider({ fetchFn: failing, now, sleep: noSleep }, new TtlCache(now));
    await expect(p2.searchByName('y')).rejects.toMatchObject({ kind: 'http' });
    await expect(p2.searchByName('y')).rejects.toMatchObject({ kind: 'http' });
    expect(failing.mock.calls.length).toBe(4); // 2 attempts x 2 calls, no cache
  });
});

describe('aggregator', () => {
  it('partial failure keeps other providers, groups separate, skips unavailable', async () => {
    const ok = new RxNormProvider(
      { fetchFn: fetchReturning(rxFixture), now, sleep: noSleep },
      new TtlCache(now),
    );
    const bad: MedicineDataProvider = {
      ...new DailyMedProvider({}, new TtlCache(now)),
      searchByName: async () => {
        throw new ProviderError('rate_limit', 'slow down', { status: 429 });
      },
      searchByIngredient: async () => [],
      getDetails: async () => {
        throw new ProviderError('http', 'nope');
      },
    };
    const groups = await searchExternal('ibuprofen', 'name', [ok, bad, new MoroccanProvider()]);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ ok: true, count: 2 });
    expect(groups[1].ok).toBe(false);
    expect(groups[1].error?.kind).toBe('rate_limit');
    // Same medicine from two providers stays in separate groups.
    expect(groups[0].results.every((r) => r.provider === 'rxnorm')).toBe(true);
  });
});
