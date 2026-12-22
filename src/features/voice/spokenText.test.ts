import { describe, expect, it } from 'vitest';

import { demoMedicines } from '../../data/demo/demoMedicines';
import type { Medicine } from '../../types/medicine';
import { buildMedicineSpeech, buildWarningsSpeech } from './spokenText';

const demo = demoMedicines[0];

const verified: Medicine = {
  id: 'verified-1',
  brandName: 'VerifiedBrand',
  genericName: 'Genericum',
  manufacturer: 'Acme',
  activeIngredients: ['Genericum'],
  form: 'Tablet',
  strength: '10 mg',
  warnings: ['Do not use if allergic to Genericum.'],
  storageInstructions: ['Store below 25°C.'],
  sourceName: 'Official source',
  verificationStatus: 'verified',
};

describe('buildMedicineSpeech', () => {
  it('reads demo record fields unchanged with the demonstration disclaimer', () => {
    const speech = buildMedicineSpeech(demo, 'en');
    expect(speech).toContain(demo.brandName);
    expect(speech).toContain(demo.genericName);
    expect(speech).toContain(demo.manufacturer);
    expect(speech).toContain('fictitious record for demonstration');
    expect(speech).toContain('not medical information');
  });

  it('reads uncertainty instead of warnings/storage for demo records', () => {
    const speech = buildMedicineSpeech(demo, 'en');
    expect(speech).toContain('No verified warnings in this record');
    expect(speech).toContain('does not mean the medicine has no warnings');
    expect(speech).toContain('No verified storage instructions in this record');
  });

  it('never adds dosage/diagnosis/prescription/start-stop/safe-for-you content', () => {
    for (const medicine of [demo, verified]) {
      const speech = buildMedicineSpeech(medicine, 'en').toLowerCase();
      expect(speech).not.toMatch(/take \d|twice daily|once daily|you should take|recommended dose/);
      expect(speech).not.toContain('safe for you to take');
      expect(speech).toContain('does not diagnose, prescribe, or recommend a dosage');
      expect(speech).toContain('cannot say whether a medicine is safe or right for you');
    }
  });

  it('labels packaging strength as not an instruction', () => {
    const speech = buildMedicineSpeech(demo, 'en');
    expect(speech).toContain(`Packaging strength: ${demo.strength}`);
    expect(speech).toContain('not an instruction on how much to take');
  });

  it('reads verified warnings/storage verbatim with source attribution', () => {
    const speech = buildMedicineSpeech(verified, 'en');
    expect(speech).toContain('Do not use if allergic to Genericum.');
    expect(speech).toContain('Store below 25°C.');
    expect(speech).toContain('From source: Official source');
    expect(speech).not.toContain('No verified warnings');
  });

  it('does not read unverified warning text even if present in the record', () => {
    const sneaky: Medicine = {
      ...verified,
      verificationStatus: 'unverified',
      warnings: ['INVENTED WARNING TEXT'],
      storageInstructions: ['INVENTED STORAGE TEXT'],
    };
    const speech = buildMedicineSpeech(sneaky, 'en');
    expect(speech).not.toContain('INVENTED WARNING TEXT');
    expect(speech).not.toContain('INVENTED STORAGE TEXT');
    expect(speech).toContain('No verified warnings in this record');
  });

  it('uses French/Arabic framing while keeping record values unchanged', () => {
    const fr = buildMedicineSpeech(demo, 'fr');
    expect(fr).toContain('Informations sur le médicament');
    expect(fr).toContain(demo.brandName);
    expect(fr).toContain('fiche fictive de démonstration');
    const ar = buildMedicineSpeech(demo, 'ar');
    expect(ar).toContain('معلومات الدواء');
    expect(ar).toContain(demo.brandName);
    expect(ar).toContain('سجل خيالي للتوضيح');
  });
});

describe('buildWarningsSpeech', () => {
  it('demo: uncertainty wording + demo disclaimer, no invented warnings', () => {
    const speech = buildWarningsSpeech(demo, 'en');
    expect(speech).toContain(demo.brandName);
    expect(speech).toContain('fictitious record for demonstration');
    expect(speech).toContain('No verified warnings in this record');
    expect(speech).toContain('Check the packaging leaflet');
  });

  it('verified: reads the displayed verified warnings', () => {
    const speech = buildWarningsSpeech(verified, 'en');
    expect(speech).toContain('Verified warnings');
    expect(speech).toContain('Do not use if allergic to Genericum.');
  });

  it('verified but empty: says none are listed, not that none exist', () => {
    const speech = buildWarningsSpeech({ ...verified, warnings: [] }, 'en');
    expect(speech).toContain('No warnings are listed in the verified source');
    expect(speech).toContain('does not mean the medicine has no warnings');
  });
});
