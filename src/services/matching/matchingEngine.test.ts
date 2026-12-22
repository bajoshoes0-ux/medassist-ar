/**
 * Matching engine tests (PROMPT 08) — pure, no React, no network.
 * Demo catalog records are fictitious; custom fixtures cover shared
 * generics / similar brands the demo set does not contain.
 */
import { describe, expect, it } from 'vitest';

import { demoMedicines } from '../../data/demo/demoMedicines';
import type { Medicine } from '../../types/medicine';
import { CatalogMedicineIdentificationService } from './identificationService';
import { identifyMedicine } from './matchingEngine';
import { normalizeBarcodeValue, normalizeText, tokenize } from './normalize';
import { DemoMedicineService } from '../medicineService';

function fixture(overrides: Partial<Medicine>): Medicine {
  return {
    id: 'fixture',
    brandName: 'FixtureBrand',
    genericName: 'FixtureGeneric',
    manufacturer: 'Fixture Labs',
    activeIngredients: ['FixtureGeneric'],
    form: 'Tablet',
    warnings: [],
    storageInstructions: [],
    sourceName: 'test fixture',
    verificationStatus: 'demo',
    ...overrides,
  };
}

describe('normalization', () => {
  it('lowercases, trims, collapses spacing and strips punctuation', () => {
    expect(normalizeText('  ParaNova®  —  500   mg! ')).toBe('paranova 500 mg');
    expect(normalizeText('NovaCare-Laboratories')).toBe('novacare laboratories');
  });

  it('folds French accents/diacritics and ligatures', () => {
    expect(normalizeText('Cétirizine')).toBe('cetirizine');
    expect(normalizeText('Œdème à la crème')).toBe('oedeme a la creme');
  });

  it('preserves Arabic gracefully (letters kept, vowel marks removed)', () => {
    expect(normalizeText('باراسيتامول')).toBe('باراسيتامول');
    expect(normalizeText('بَارَاسِيتَامُول')).toBe('باراسيتامول');
    expect(tokenize('دواء 500 ملغ')).toEqual(['دواء', '500', 'ملغ']);
  });

  it('normalizes barcodes (separators ignored)', () => {
    expect(normalizeBarcodeValue('2001 0000-00012')).toBe('2001000000012');
  });
});

describe('identifyMedicine status rules', () => {
  it('exact barcode + name agreement is matched (still not verified)', () => {
    const result = identifyMedicine(demoMedicines, {
      barcode: '2001 0000-00012',
      correctedProductName: 'ParaNova',
    });
    expect(result.status).toBe('matched');
    expect(result.candidates.map((m) => m.id)).toEqual(['demo-paracetamol-tablets']);
    expect(result.candidateDetails[0].reasons).toContain('Barcode matches exactly');
    expect(result.candidateDetails[0].reasons).toContain('Brand matches corrected name');
    expect(result.reasons.join(' ')).toMatch(/not verification/i);
  });

  it('exact barcode alone is uncertain, never matched', () => {
    const result = identifyMedicine(demoMedicines, { barcode: '2001000000012' });
    expect(result.status).toBe('uncertain');
    expect(result.candidates.map((m) => m.brandName)).toEqual(['ParaNova']);
    expect(result.reasons.join(' ')).toMatch(/barcode match alone does not prove/i);
    expect(result.candidateDetails[0].reasons.join(' ')).toMatch(/not proof of identity/i);
  });

  it('exact name + manufacturer is matched', () => {
    const result = identifyMedicine(demoMedicines, {
      correctedProductName: '  paranova ',
      manufacturerCandidate: 'NovaCare Laboratories',
    });
    expect(result.status).toBe('matched');
    expect(result.candidates).toHaveLength(1);
    expect(result.candidateDetails[0].reasons).toContain('Manufacturer matches exactly');
  });

  it('exact brand + generic/ingredient corroborates', () => {
    const result = identifyMedicine(demoMedicines, {
      correctedProductName: 'ParaNova',
      activeIngredientCandidate: 'Paracetamol',
      strengthCandidate: '500mg',
    });
    expect(result.status).toBe('matched');
  });

  it('exact brand alone is uncertain (no corroboration)', () => {
    const result = identifyMedicine(demoMedicines, { correctedProductName: 'ParaNova' });
    expect(result.status).toBe('uncertain');
    expect(result.reasons.join(' ')).toMatch(/no manufacturer, ingredient, or barcode/i);
  });

  it('shared generic/ingredient gives multiple_matches', () => {
    const catalog = [
      fixture({
        id: 'a',
        brandName: 'ParaOne',
        genericName: 'Paracetamol',
        activeIngredients: ['Paracetamol'],
      }),
      fixture({
        id: 'b',
        brandName: 'ParaTwo',
        genericName: 'Paracetamol',
        activeIngredients: ['Paracetamol'],
        manufacturer: 'Other Labs',
      }),
    ];
    const result = identifyMedicine(catalog, { activeIngredientCandidate: 'paracetamol' });
    expect(result.status).toBe('multiple_matches');
    expect(result.candidates.map((m) => m.id).sort()).toEqual(['a', 'b']);
  });

  it('shared manufacturer gives multiple_matches', () => {
    const result = identifyMedicine(demoMedicines, {
      manufacturerCandidate: 'NovaCare Laboratories',
    });
    expect(result.status).toBe('multiple_matches');
    expect(result.candidates.length).toBeGreaterThan(1);
    expect(result.candidates.every((m) => m.manufacturer === 'NovaCare Laboratories')).toBe(true);
  });

  it('similar brands give multiple_matches', () => {
    const catalog = [
      fixture({ id: 'a', brandName: 'ParaNova' }),
      fixture({ id: 'b', brandName: 'ParaNove', manufacturer: 'Other Labs' }),
    ];
    const result = identifyMedicine(catalog, { correctedProductName: 'ParaNov' });
    expect(result.status).toBe('multiple_matches');
    expect(result.candidates).toHaveLength(2);
  });

  it('weak partial similarity alone is uncertain', () => {
    const result = identifyMedicine(demoMedicines, { correctedProductName: 'Para' });
    expect(result.status).toBe('uncertain');
    expect(result.candidates.map((m) => m.brandName)).toEqual(['ParaNova']);
    expect(result.candidateDetails[0].reasons.join(' ')).toMatch(/partial/i);
  });

  it('no plausible candidate is not_found', () => {
    const result = identifyMedicine(demoMedicines, {
      correctedProductName: 'ZzzNoSuchMedicine',
      barcode: '4006381333931',
    });
    expect(result.status).toBe('not_found');
    expect(result.candidates).toEqual([]);
    expect(result.reasons.join(' ')).toMatch(/nothing is guessed/i);
  });

  it('empty / missing input is not_found with an explanation', () => {
    for (const input of [{}, { barcode: '  ' }, { ocrText: '', correctedProductName: ' ' }]) {
      const result = identifyMedicine(demoMedicines, input);
      expect(result.status).toBe('not_found');
      expect(result.candidates).toEqual([]);
      expect(result.reasons.join(' ')).toMatch(/nothing can be matched/i);
    }
  });

  it('a single OCR word never confirms', () => {
    const result = identifyMedicine(demoMedicines, { ocrText: 'ParaNova' });
    expect(result.status).toBe('uncertain');
    expect(result.candidates.map((m) => m.brandName)).toEqual(['ParaNova']);
    expect(result.reasons.join(' ')).toMatch(/only one ocr word matched/i);
    expect(result.candidateDetails[0].reasons.join(' ')).toMatch(/only one ocr word/i);
  });

  it('full OCR text with brand + manufacturer + ingredient corroborates', () => {
    const ocrText = 'ParaNova\nActive ingredient: Paracetamol\nNovaCare Laboratories\n500 mg';
    const result = identifyMedicine(demoMedicines, { ocrText });
    expect(result.status).toBe('matched');
    expect(result.candidates.map((m) => m.brandName)).toEqual(['ParaNova']);
    expect(result.originalOcrText).toBe(ocrText);
  });

  it('conflicting barcode vs name is uncertain and picks neither', () => {
    const result = identifyMedicine(demoMedicines, {
      barcode: '2001000000012', // ParaNova
      correctedProductName: 'IbuAtlas',
      manufacturerCandidate: 'Atlas Generics',
    });
    expect(result.status).toBe('uncertain');
    expect(result.candidates.map((m) => m.brandName).sort()).toEqual(['IbuAtlas', 'ParaNova']);
    expect(result.reasons.join(' ')).toMatch(/conflicting signals/i);
    expect(result.reasons.join(' ')).toMatch(/neither is picked/i);
    const ibu = result.candidateDetails.find((d) => d.medicine.brandName === 'IbuAtlas');
    expect(ibu?.reasons.join(' ')).toMatch(/barcode differs/i);
  });

  it('manufacturer difference is reported in plain language', () => {
    const result = identifyMedicine(demoMedicines, {
      correctedProductName: 'ParaNova',
      manufacturerCandidate: 'Atlas Generics',
    });
    expect(result.status).toBe('uncertain');
    expect(result.reasons.join(' ')).toMatch(/conflicting/i);
    const para = result.candidateDetails.find((d) => d.medicine.brandName === 'ParaNova');
    expect(para?.reasons).toContain(
      'Manufacturer differs: OCR/corrected "Atlas Generics" vs catalog "NovaCare Laboratories"',
    );
  });

  it('accented / punctuated corrected input still matches', () => {
    const result = identifyMedicine(demoMedicines, {
      correctedProductName: 'CetraGen!',
      activeIngredientCandidate: 'cétirizine hydrochloride',
      manufacturerCandidate: '  MediGen   Health ',
    });
    expect(result.status).toBe('matched');
    expect(result.candidates.map((m) => m.brandName)).toEqual(['CetraGen']);
  });
});

describe('result shape and safety', () => {
  it('omits confidence entirely (no fake probability)', () => {
    const inputs = [
      { barcode: '2001000000012', correctedProductName: 'ParaNova' },
      { barcode: '2001000000012' },
      { manufacturerCandidate: 'NovaCare Laboratories' },
      {},
    ];
    for (const input of inputs) {
      const result = identifyMedicine(demoMedicines, input);
      expect(result.confidence).toBeUndefined();
      expect('confidence' in result).toBe(false);
    }
  });

  it('preserves original OCR verbatim and echoes normalized input', () => {
    const ocrText = '  ParaNova®\n500 MG!! ';
    const result = identifyMedicine(demoMedicines, {
      ocrText,
      correctedProductName: ' ParaNova ',
      strengthCandidate: '500 mg',
    });
    expect(result.originalOcrText).toBe(ocrText);
    expect(result.input.correctedProductName).toBe(' ParaNova ');
    expect(result.normalizedInput.correctedProductName).toBe('paranova');
    expect(result.normalizedInput.strengthCandidate).toBe('500mg');
    expect(result.normalizedInput.ocrText).toBe('paranova 500 mg');
  });

  it('provides field-by-field differences incl. verification status', () => {
    const result = identifyMedicine(demoMedicines, {
      barcode: '2001000000012',
      correctedProductName: 'ParaNova',
      manufacturerCandidate: 'Wrong Labs',
    });
    const detail = result.candidateDetails.find((d) => d.medicine.brandName === 'ParaNova');
    const byField = Object.fromEntries((detail?.differences ?? []).map((d) => [d.field, d]));
    expect(byField.brandName.outcome).toBe('match');
    expect(byField.manufacturer.outcome).toBe('differs');
    expect(byField.manufacturer.inputValue).toBe('Wrong Labs');
    expect(byField.form.outcome).toBe('not_provided');
    expect(byField.strength.catalogValue).toBe('500 mg');
    expect(byField.activeIngredients.catalogValue).toBe('Paracetamol');
    expect(byField.barcode.outcome).toBe('match');
    expect(byField.verificationStatus.catalogValue).toBe('demo');
    expect(byField.verificationStatus.note).toMatch(/not authoritative/i);
  });

  it('reasons are meaningful plain language, never a score', () => {
    const result = identifyMedicine(demoMedicines, {
      correctedProductName: 'ParaNova',
      manufacturerCandidate: 'NovaCare Laboratories',
      activeIngredientCandidate: 'Paracetamol',
    });
    const allReasons = [...result.reasons, ...result.candidateDetails.flatMap((d) => d.reasons)];
    expect(allReasons.length).toBeGreaterThan(2);
    expect(allReasons.join(' ')).not.toMatch(/%|confidence|probability/i);
  });
});

describe('CatalogMedicineIdentificationService', () => {
  it('identifies through the MedicineService interface', async () => {
    const service = new CatalogMedicineIdentificationService(
      new DemoMedicineService({ delayMs: 0 }),
    );
    const result = await service.identify({ barcode: '2001000000012' });
    expect(result.status).toBe('uncertain');
    expect(result.candidates[0].brandName).toBe('ParaNova');
  });
});
