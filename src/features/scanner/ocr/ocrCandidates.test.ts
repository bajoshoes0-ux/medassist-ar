import { describe, expect, it } from 'vitest';

import { extractOcrCandidates } from './ocrCandidates';

describe('extractOcrCandidates', () => {
  it('extracts English packaging fields', () => {
    const result = extractOcrCandidates(
      [
        'ParaNova',
        'Paracetamol 500 mg',
        'Active ingredient: Paracetamol',
        'NovaCare Laboratories',
        '20 tablets',
      ].join('\n'),
    );
    expect(result.productName).toBe('ParaNova');
    expect(result.manufacturer).toBe('NovaCare Laboratories');
    expect(result.activeIngredients).toEqual(['Paracetamol']);
    expect(result.strength).toBe('500 mg');
    expect(result.otherText).toContain('20 tablets');
  });

  it('extracts French packaging fields', () => {
    const result = extractOcrCandidates(
      [
        'DoliFictif 1000 mg',
        'Principe actif : Paracétamol',
        'Laboratoire : PharmaFictive',
        'Comprimés pelliculés',
      ].join('\n'),
    );
    expect(result.productName).toBe('DoliFictif');
    expect(result.strength).toBe('1000 mg');
    expect(result.activeIngredients).toEqual(['Paracétamol']);
    expect(result.manufacturer).toBe('PharmaFictive');
  });

  it('reads ingredients from the line after a bare label', () => {
    const result = extractOcrCandidates('CetraGen\nComposition\nCetirizine hydrochloride\n10 mg');
    expect(result.activeIngredients).toEqual(['Cetirizine hydrochloride']);
    expect(result.strength).toBe('10 mg');
  });

  it('handles a single word and missing fields without inventing', () => {
    const result = extractOcrCandidates('ParaNova');
    expect(result.productName).toBe('ParaNova');
    expect(result.manufacturer).toBe('');
    expect(result.activeIngredients).toEqual([]);
    expect(result.strength).toBe('');
    expect(result.otherText).toBe('');
  });

  it('returns empty candidates for empty text', () => {
    expect(extractOcrCandidates('  \n ')).toEqual({
      productName: '',
      manufacturer: '',
      activeIngredients: [],
      strength: '',
      otherText: '',
    });
  });

  it('finds percent and per-ml strengths as text, deduplicated', () => {
    const result = extractOcrCandidates('CreamFictive 2%\n2 %\nSyrupFictive 5 mg/ml');
    expect(result.strength).toBe('2 %, 5 mg/ml');
  });

  it('does not propose a manufacturer or ingredient that is absent', () => {
    const result = extractOcrCandidates('MysteryBox\nKeep out of reach of children');
    expect(result.manufacturer).toBe('');
    expect(result.activeIngredients).toEqual([]);
    expect(result.otherText).toContain('Keep out of reach');
  });
});
