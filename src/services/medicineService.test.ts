import { describe, expect, it } from 'vitest';

import { demoMedicines, EXAMPLE_DEMO_BARCODE } from '../data/demo/demoMedicines';
import { DemoMedicineService, filterMedicines } from './medicineService';

const service = new DemoMedicineService({ delayMs: 0 });

function isValidEan13(barcode: string): boolean {
  if (!/^\d{13}$/.test(barcode)) return false;
  const sum = barcode
    .slice(0, 12)
    .split('')
    .reduce((total, digit, index) => total + Number(digit) * (index % 2 === 0 ? 1 : 3), 0);
  return (10 - (sum % 10)) % 10 === Number(barcode[12]);
}

describe('demo medicine dataset integrity', () => {
  it('has 8–10 fictitious demo records with unique ids', () => {
    expect(demoMedicines.length).toBeGreaterThanOrEqual(8);
    expect(demoMedicines.length).toBeLessThanOrEqual(10);
    expect(new Set(demoMedicines.map((medicine) => medicine.id)).size).toBe(demoMedicines.length);
    for (const medicine of demoMedicines) {
      expect(medicine.verificationStatus).toBe('demo');
      expect(medicine.sourceName).toMatch(/demonstration dataset/i);
      expect(medicine.sourceName).toMatch(/fictitious/i);
      expect(medicine.description).toMatch(/demonstration record/i);
      expect(medicine.description).toMatch(/not a real product/i);
    }
  });

  it('never carries invented warnings, storage instructions or verification', () => {
    for (const medicine of demoMedicines) {
      expect(medicine.warnings).toEqual([]);
      expect(medicine.storageInstructions).toEqual([]);
      expect(medicine.lastVerifiedAt).toBeUndefined();
      expect(medicine.sourceUrl).toBeUndefined();
    }
  });

  it('demo barcodes are unique, valid-format EAN-13 with correct check digits', () => {
    const barcodes = demoMedicines
      .map((medicine) => medicine.barcode)
      .filter((barcode): barcode is string => Boolean(barcode));
    // Most records carry a demo barcode for later scanner lookup.
    expect(barcodes.length).toBeGreaterThan(demoMedicines.length / 2);
    expect(new Set(barcodes).size).toBe(barcodes.length);
    for (const barcode of barcodes) {
      expect(isValidEan13(barcode)).toBe(true);
    }
    expect(barcodes).toContain(EXAMPLE_DEMO_BARCODE);
  });

  it('covers varied forms for filtering', async () => {
    const forms = await service.listForms();
    expect(forms).toEqual(['Capsule', 'Cream', 'Drops', 'Gel', 'Syrup', 'Tablet']);
  });
});

describe('DemoMedicineService search and filter', () => {
  it('empty query returns the whole catalog', async () => {
    const results = await service.searchMedicines({ query: '   ' });
    expect(results).toHaveLength(demoMedicines.length);
    expect(await service.listMedicines()).toHaveLength(demoMedicines.length);
  });

  it('searches by brand name, case-insensitive, trimmed and partial', async () => {
    const results = await service.searchMedicines({ query: '  paran ' });
    expect(results.map((medicine) => medicine.brandName)).toEqual(['ParaNova']);
  });

  it('searches by generic name', async () => {
    const results = await service.searchMedicines({ query: 'IBUPROFEN' });
    expect(results.map((medicine) => medicine.id)).toEqual(['demo-ibuprofen-tablets']);
  });

  it('searches by active ingredient', async () => {
    const results = await service.searchMedicines({ query: 'cetirizine hydrochloride' });
    expect(results.map((medicine) => medicine.brandName)).toEqual(['CetraGen']);
    const vitamin = await service.searchMedicines({ query: 'vitamin d3' });
    expect(vitamin.map((medicine) => medicine.brandName)).toEqual(['VitaNova D']);
  });

  it('filters by form', async () => {
    const syrups = await service.searchMedicines({ form: 'Syrup' });
    expect(syrups.map((medicine) => medicine.brandName).sort()).toEqual(['AmoxiCare', 'LoraGen']);
    const all = await service.searchMedicines({ form: '' });
    expect(all).toHaveLength(demoMedicines.length);
  });

  it('combines search and form filter', async () => {
    const syrupMatch = await service.searchMedicines({ query: 'loratadine', form: 'Syrup' });
    expect(syrupMatch.map((medicine) => medicine.brandName)).toEqual(['LoraGen']);
    const wrongForm = await service.searchMedicines({ query: 'loratadine', form: 'Tablet' });
    expect(wrongForm).toEqual([]);
  });

  it('returns no results when nothing matches', async () => {
    expect(await service.searchMedicines({ query: 'zzz-no-such-medicine' })).toEqual([]);
  });

  it('filterMedicines is a pure function over any list', () => {
    expect(filterMedicines(demoMedicines, { query: 'nova' }).length).toBeGreaterThan(0);
    expect(filterMedicines([], { query: 'nova' })).toEqual([]);
  });
});

describe('DemoMedicineService lookup', () => {
  it('getMedicineById returns known records and null for unknown ids', async () => {
    const known = await service.getMedicineById('demo-paracetamol-tablets');
    expect(known?.brandName).toBe('ParaNova');
    expect(await service.getMedicineById('unknown-xyz')).toBeNull();
  });

  it('getMedicineByBarcode resolves demo barcodes and null otherwise', async () => {
    const known = await service.getMedicineByBarcode(EXAMPLE_DEMO_BARCODE);
    expect(known?.id).toBe('demo-paracetamol-tablets');
    const spaced = await service.getMedicineByBarcode('2001 0000 0001 2');
    expect(spaced?.id).toBe('demo-paracetamol-tablets');
    expect(await service.getMedicineByBarcode('2001000000999')).toBeNull();
    expect(await service.getMedicineByBarcode('')).toBeNull();
  });
});
