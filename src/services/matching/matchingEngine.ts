/**
 * Medicine identification & matching engine (PROMPT 08) — pure and
 * React-independent: `identifyMedicine(medicines, input)` compares
 * barcode / OCR / corrected-field signals against catalog records and
 * explains the outcome with plain reasons.
 *
 * Status rules (also in docs/ARCHITECTURE.md):
 * - `matched`: ONE candidate with corroboration — e.g. exact barcode
 *   PLUS brand/manufacturer/ingredient agreement, or exact brand PLUS
 *   manufacturer/generic/ingredient (or strength) agreement — clearly
 *   ahead of any other plausible candidate. Matched is still NOT
 *   verified: the UI keeps the packaging-confirmation gate.
 * - `uncertain`: a single plausible candidate without corroboration
 *   (exact barcode alone, exact brand alone, a single OCR word, weak
 *   partial similarity), or conflicting signals (barcode points to A,
 *   name points to B) — conflicts are never silently resolved.
 * - `multiple_matches`: more than one plausible candidate without a
 *   clear corroborated winner (shared generic/ingredient/manufacturer,
 *   similar brands) — the user must select and compare packaging.
 * - `not_found`: no candidate above the plausibility threshold, or no
 *   usable signal at all (empty input).
 *
 * Thresholds: exact normalized equality is a strong signal; a
 * contains/token-overlap comparison (shared tokens ≥ half of the
 * shorter side, or one normalized value containing the other with at
 * least 3 characters) is a weaker partial signal. The internal ranking
 * score only orders candidates; it is never a confidence/probability
 * and `confidence` is omitted from results (see types.ts).
 */
import type { Medicine } from '../../types/medicine';
import { normalizeBarcodeValue, normalizeStrength, normalizeText, tokenize } from './normalize';
import type {
  CandidateMatchDetail,
  FieldDifference,
  MedicineIdentificationInput,
  MedicineMatchResult,
  NormalizedIdentificationInput,
} from './types';

/** Minimum internal score for a candidate to be listed as plausible. */
const PLAUSIBLE_THRESHOLD = 15;
/** Score lead a corroborated winner needs over the runner-up. */
const WINNER_MARGIN = 30;

type SignalGroup = 'barcode' | 'brand' | 'manufacturer' | 'ingredient' | 'strength';

interface Evaluation {
  medicine: Medicine;
  score: number;
  reasons: string[];
  /** Signal groups with an exact/strong agreement. */
  strong: Set<SignalGroup>;
  barcodeExact: boolean;
  brandExact: boolean;
  manufacturerExact: boolean;
  manufacturerDiffers: boolean;
  /** Distinct OCR tokens that matched this record. */
  ocrMatchedTokens: Set<string>;
}

type Comparison = 'exact' | 'partial' | 'none';

/**
 * Compare two already-normalized values. Partial = one contains the
 * other (≥3 chars) or token overlap covers ≥ half the shorter side.
 */
function compareNormalized(input: string, catalog: string): Comparison {
  if (!input || !catalog) return 'none';
  if (input === catalog) return 'exact';
  const shorter = input.length <= catalog.length ? input : catalog;
  const longer = shorter === input ? catalog : input;
  if (shorter.length >= 3 && longer.includes(shorter)) return 'partial';
  const inputTokens = new Set(input.split(' '));
  const catalogTokens = new Set(catalog.split(' '));
  const shared = [...inputTokens].filter((token) => catalogTokens.has(token)).length;
  const smallerSide = Math.min(inputTokens.size, catalogTokens.size);
  if (shared > 0 && shared / smallerSide >= 0.5) return 'partial';
  return 'none';
}

/** Does normalized OCR text contain the normalized phrase as words? */
function ocrContainsPhrase(normalizedOcr: string, normalizedPhrase: string): boolean {
  if (!normalizedOcr || !normalizedPhrase) return false;
  return ` ${normalizedOcr} `.includes(` ${normalizedPhrase} `);
}

function splitIngredients(value: string | undefined): string[] {
  return (value ?? '')
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function evaluate(
  medicine: Medicine,
  input: MedicineIdentificationInput,
  normalized: NormalizedIdentificationInput,
): Evaluation {
  const evaluation: Evaluation = {
    medicine,
    score: 0,
    reasons: [],
    strong: new Set(),
    barcodeExact: false,
    brandExact: false,
    manufacturerExact: false,
    manufacturerDiffers: false,
    ocrMatchedTokens: new Set(),
  };
  const addSignal = (group: SignalGroup, points: number, reason: string, strong: boolean) => {
    // Each signal group counts once, at its best strength, so OCR text
    // plus corrected fields describing the same fact cannot inflate.
    if (evaluation.strong.has(group) && strong) return;
    evaluation.score += points;
    evaluation.reasons.push(reason);
    if (strong) evaluation.strong.add(group);
  };

  // --- Barcode -------------------------------------------------------
  if (normalized.barcode) {
    const catalogBarcode = medicine.barcode ? normalizeBarcodeValue(medicine.barcode) : '';
    if (catalogBarcode && catalogBarcode === normalized.barcode) {
      evaluation.barcodeExact = true;
      addSignal('barcode', 100, 'Barcode matches exactly', true);
    } else if (catalogBarcode) {
      evaluation.score -= 40;
      evaluation.reasons.push(
        `Barcode differs: provided ${input.barcode?.trim()} vs catalog ${medicine.barcode}`,
      );
    }
  }

  // --- Brand / generic from corrected product name -------------------
  const brandNorm = normalizeText(medicine.brandName);
  const genericNorm = normalizeText(medicine.genericName);
  if (normalized.correctedProductName) {
    const brandComparison = compareNormalized(normalized.correctedProductName, brandNorm);
    if (brandComparison === 'exact') {
      evaluation.brandExact = true;
      addSignal('brand', 50, 'Brand matches corrected name', true);
    } else if (brandComparison === 'partial') {
      addSignal('brand', 20, 'Brand is similar to corrected name (partial match)', false);
    }
    const genericComparison = compareNormalized(normalized.correctedProductName, genericNorm);
    if (genericComparison === 'exact') {
      addSignal('ingredient', 30, 'Generic name matches corrected name', true);
    } else if (genericComparison === 'partial' && brandComparison === 'none') {
      addSignal('ingredient', 15, 'Generic name is similar to corrected name', false);
    }
  }

  // --- Manufacturer --------------------------------------------------
  const manufacturerNorm = normalizeText(medicine.manufacturer);
  if (normalized.manufacturerCandidate) {
    const comparison = compareNormalized(normalized.manufacturerCandidate, manufacturerNorm);
    if (comparison === 'exact') {
      evaluation.manufacturerExact = true;
      addSignal('manufacturer', 30, 'Manufacturer matches exactly', true);
    } else if (comparison === 'partial') {
      addSignal('manufacturer', 20, 'Manufacturer partly matches the corrected manufacturer', true);
    } else {
      evaluation.manufacturerDiffers = true;
      evaluation.score -= 20;
      evaluation.reasons.push(
        `Manufacturer differs: OCR/corrected "${input.manufacturerCandidate?.trim()}" vs catalog "${medicine.manufacturer}"`,
      );
    }
  }

  // --- Active ingredients / generic ----------------------------------
  const ingredientCandidates = splitIngredients(input.activeIngredientCandidate);
  for (const candidate of ingredientCandidates) {
    const candidateNorm = normalizeText(candidate);
    const ingredientNorms = medicine.activeIngredients.map(normalizeText);
    if (ingredientNorms.includes(candidateNorm) || candidateNorm === genericNorm) {
      addSignal(
        'ingredient',
        30,
        candidateNorm === genericNorm && !ingredientNorms.includes(candidateNorm)
          ? 'Generic name matches the corrected ingredient'
          : 'Active ingredient matches the corrected ingredient',
        true,
      );
    } else if (
      ingredientNorms.some((norm) => compareNormalized(candidateNorm, norm) === 'partial')
    ) {
      addSignal(
        'ingredient',
        15,
        'Active ingredient partly matches the corrected ingredient',
        false,
      );
    }
  }

  // --- Strength (packaging text only) --------------------------------
  if (normalized.strengthCandidate) {
    const catalogStrength = medicine.strength ? normalizeStrength(medicine.strength) : '';
    if (catalogStrength && catalogStrength === normalized.strengthCandidate) {
      addSignal('strength', 15, 'Strength text matches the packaging text provided', true);
    } else if (catalogStrength) {
      evaluation.score -= 10;
      evaluation.reasons.push(
        `Strength text differs: provided "${input.strengthCandidate?.trim()}" vs catalog "${medicine.strength}"`,
      );
    }
  }

  // --- Raw OCR text phrases ------------------------------------------
  // OCR phrases corroborate only as whole phrases; a lone matched word
  // is flagged by the caller as insufficient on its own.
  if (normalized.ocrText) {
    const ocrPhrase = (
      phraseNorm: string,
      group: SignalGroup,
      points: number,
      reason: string,
      exactFlag?: () => void,
    ) => {
      if (!ocrContainsPhrase(normalized.ocrText ?? '', phraseNorm)) return;
      for (const token of phraseNorm.split(' ')) evaluation.ocrMatchedTokens.add(token);
      exactFlag?.();
      addSignal(group, points, reason, true);
    };
    if (!normalized.correctedProductName) {
      ocrPhrase(brandNorm, 'brand', 50, 'Brand name appears in the OCR text', () => {
        evaluation.brandExact = true;
      });
      ocrPhrase(genericNorm, 'ingredient', 30, 'Generic name appears in the OCR text');
    }
    if (!normalized.manufacturerCandidate) {
      ocrPhrase(
        manufacturerNorm,
        'manufacturer',
        30,
        'Manufacturer appears in the OCR text',
        () => {
          evaluation.manufacturerExact = true;
        },
      );
    }
    if (ingredientCandidates.length === 0) {
      for (const ingredient of medicine.activeIngredients) {
        ocrPhrase(
          normalizeText(ingredient),
          'ingredient',
          30,
          'Active ingredient appears in the OCR text',
        );
      }
    }
    if (!normalized.strengthCandidate && medicine.strength) {
      const strengthNorm = normalizeText(medicine.strength);
      if (ocrContainsPhrase(normalized.ocrText, strengthNorm)) {
        for (const token of strengthNorm.split(' ')) evaluation.ocrMatchedTokens.add(token);
        addSignal('strength', 15, 'Strength text appears in the OCR text', true);
      }
    }
  }

  // Brand differs (listed via another signal): say so plainly.
  if (
    normalized.correctedProductName &&
    !evaluation.brandExact &&
    compareNormalized(normalized.correctedProductName, brandNorm) === 'none' &&
    (evaluation.barcodeExact || evaluation.manufacturerExact)
  ) {
    evaluation.reasons.push(
      `Brand differs: corrected "${input.correctedProductName?.trim()}" vs catalog "${medicine.brandName}"`,
    );
  }

  return evaluation;
}

function isCorroborated(evaluation: Evaluation): boolean {
  const { strong } = evaluation;
  if (
    strong.has('barcode') &&
    (strong.has('brand') || strong.has('manufacturer') || strong.has('ingredient'))
  ) {
    return true;
  }
  if (
    strong.has('brand') &&
    (strong.has('manufacturer') || strong.has('ingredient') || strong.has('strength'))
  ) {
    return true;
  }
  // No brand/barcode: generic/ingredient + manufacturer + strength
  // together are the minimum corroboration.
  return strong.has('ingredient') && strong.has('manufacturer') && strong.has('strength');
}

function buildDifferences(
  medicine: Medicine,
  input: MedicineIdentificationInput,
  normalized: NormalizedIdentificationInput,
): FieldDifference[] {
  const textField = (
    field: FieldDifference['field'],
    label: string,
    inputValue: string | undefined,
    inputNorm: string | undefined,
    catalogValue: string,
  ): FieldDifference => {
    if (!inputValue?.trim()) {
      return {
        field,
        label,
        catalogValue,
        outcome: 'not_provided',
        note: 'Not provided — compare with your packaging.',
      };
    }
    const comparison = compareNormalized(inputNorm ?? '', normalizeText(catalogValue));
    return {
      field,
      label,
      inputValue: inputValue.trim(),
      catalogValue,
      outcome: comparison === 'none' ? 'differs' : 'match',
      note:
        comparison === 'exact'
          ? 'Matches the catalog record.'
          : comparison === 'partial'
            ? 'Partly matches the catalog record — check the packaging.'
            : 'Differs from the catalog record.',
    };
  };

  const ingredientInput = input.activeIngredientCandidate?.trim();
  const ingredientMatch = splitIngredients(input.activeIngredientCandidate).some((candidate) => {
    const candidateNorm = normalizeText(candidate);
    return (
      candidateNorm === normalizeText(medicine.genericName) ||
      medicine.activeIngredients.some(
        (ingredient) => compareNormalized(candidateNorm, normalizeText(ingredient)) !== 'none',
      )
    );
  });

  const strengthInput = input.strengthCandidate?.trim();
  const catalogStrength = medicine.strength ?? 'Not available';

  const barcodeInput = input.barcode?.trim();
  const catalogBarcode = medicine.barcode ?? 'Not available';

  return [
    textField(
      'brandName',
      'Brand name',
      input.correctedProductName,
      normalized.correctedProductName,
      medicine.brandName,
    ),
    textField(
      'genericName',
      'Generic name',
      input.activeIngredientCandidate,
      ingredientInput
        ? normalizeText(splitIngredients(input.activeIngredientCandidate)[0])
        : undefined,
      medicine.genericName,
    ),
    textField(
      'manufacturer',
      'Manufacturer',
      input.manufacturerCandidate,
      normalized.manufacturerCandidate,
      medicine.manufacturer,
    ),
    {
      field: 'form',
      label: 'Form',
      catalogValue: medicine.form,
      outcome: 'not_provided',
      note: 'Not provided — compare with your packaging.',
    },
    !strengthInput
      ? {
          field: 'strength',
          label: 'Strength',
          catalogValue: catalogStrength,
          outcome: medicine.strength ? 'not_provided' : 'not_in_catalog',
          note: medicine.strength
            ? 'Not provided — compare with your packaging.'
            : 'No strength in the catalog record; never inferred.',
        }
      : {
          field: 'strength',
          label: 'Strength',
          inputValue: strengthInput,
          catalogValue: catalogStrength,
          outcome: !medicine.strength
            ? 'not_in_catalog'
            : normalizeStrength(strengthInput) === normalizeStrength(medicine.strength)
              ? 'match'
              : 'differs',
          note: !medicine.strength
            ? 'No strength in the catalog record; never inferred.'
            : normalizeStrength(strengthInput) === normalizeStrength(medicine.strength)
              ? 'Strength text matches (packaging text, not a dose).'
              : 'Strength text differs from the catalog record.',
        },
    !ingredientInput
      ? {
          field: 'activeIngredients',
          label: 'Active ingredients',
          catalogValue: medicine.activeIngredients.join(', '),
          outcome: 'not_provided',
          note: 'Not provided — compare with your packaging.',
        }
      : {
          field: 'activeIngredients',
          label: 'Active ingredients',
          inputValue: ingredientInput,
          catalogValue: medicine.activeIngredients.join(', '),
          outcome: ingredientMatch ? 'match' : 'differs',
          note: ingredientMatch
            ? 'Matches the catalog record.'
            : 'Differs from the catalog record.',
        },
    !barcodeInput
      ? {
          field: 'barcode',
          label: 'Barcode',
          catalogValue: catalogBarcode,
          outcome: medicine.barcode ? 'not_provided' : 'not_in_catalog',
          note: medicine.barcode
            ? 'Not provided — compare with your packaging.'
            : 'No barcode in the catalog record.',
        }
      : {
          field: 'barcode',
          label: 'Barcode',
          inputValue: barcodeInput,
          catalogValue: catalogBarcode,
          outcome: !medicine.barcode
            ? 'not_in_catalog'
            : normalizeBarcodeValue(barcodeInput) === normalizeBarcodeValue(medicine.barcode)
              ? 'match'
              : 'differs',
          note: !medicine.barcode
            ? 'No barcode in the catalog record.'
            : normalizeBarcodeValue(barcodeInput) === normalizeBarcodeValue(medicine.barcode)
              ? 'Barcode matches exactly — presence alone is not proof of identity.'
              : 'Barcode differs from the catalog record.',
        },
    {
      field: 'verificationStatus',
      label: 'Verification status',
      catalogValue: medicine.verificationStatus,
      outcome: 'not_provided',
      note:
        medicine.verificationStatus === 'demo'
          ? 'Fictitious demonstration record — not authoritative, not a real product.'
          : medicine.verificationStatus === 'verified'
            ? 'Catalog record is marked verified; matching itself is not verification.'
            : 'Catalog record is unverified — check the packaging / ask a pharmacist.',
    },
  ];
}

function toDetail(
  evaluation: Evaluation,
  input: MedicineIdentificationInput,
  normalized: NormalizedIdentificationInput,
): CandidateMatchDetail {
  return {
    medicine: evaluation.medicine,
    reasons: evaluation.reasons,
    differences: buildDifferences(evaluation.medicine, input, normalized),
    internalRankingScore: evaluation.score,
  };
}

/**
 * Identify plausible catalog records for the provided signals.
 * Pure: same medicines + input always give the same result.
 */
export function identifyMedicine(
  medicines: Medicine[],
  input: MedicineIdentificationInput,
): MedicineMatchResult {
  const normalized: NormalizedIdentificationInput = {
    barcode: input.barcode?.trim() ? normalizeBarcodeValue(input.barcode) : undefined,
    ocrText: input.ocrText?.trim() ? normalizeText(input.ocrText) : undefined,
    correctedProductName: input.correctedProductName?.trim()
      ? normalizeText(input.correctedProductName)
      : undefined,
    manufacturerCandidate: input.manufacturerCandidate?.trim()
      ? normalizeText(input.manufacturerCandidate)
      : undefined,
    activeIngredientCandidate: input.activeIngredientCandidate?.trim()
      ? normalizeText(input.activeIngredientCandidate)
      : undefined,
    strengthCandidate: input.strengthCandidate?.trim()
      ? normalizeStrength(input.strengthCandidate)
      : undefined,
  };
  const base = {
    // confidence deliberately omitted — see types.ts.
    originalOcrText: input.ocrText,
    input,
    normalizedInput: normalized,
  };

  const hasSignal = Object.values(normalized).some(Boolean);
  if (!hasSignal) {
    return {
      ...base,
      status: 'not_found',
      candidates: [],
      candidateDetails: [],
      reasons: [
        'No barcode, OCR text, or corrected fields were provided, so nothing can be matched.',
      ],
    };
  }

  const evaluations = medicines
    .map((medicine) => evaluate(medicine, input, normalized))
    .sort((a, b) => b.score - a.score || a.medicine.brandName.localeCompare(b.medicine.brandName));
  const plausible = evaluations.filter((evaluation) => evaluation.score >= PLAUSIBLE_THRESHOLD);

  if (plausible.length === 0) {
    return {
      ...base,
      status: 'not_found',
      candidates: [],
      candidateDetails: [],
      reasons: [
        'No catalog record matches the details provided closely enough. Nothing is guessed from the input alone.',
      ],
    };
  }

  // --- Conflicting signals: never silently pick a winner. ------------
  const barcodeWinner = evaluations.find((evaluation) => evaluation.barcodeExact);
  const brandWinner = evaluations.find((evaluation) => evaluation.brandExact);
  const manufacturerWinners = evaluations.filter((evaluation) => evaluation.manufacturerExact);
  const conflictParties = new Map<string, Evaluation>();
  let conflictReason: string | undefined;
  if (barcodeWinner && brandWinner && barcodeWinner.medicine.id !== brandWinner.medicine.id) {
    conflictParties.set(barcodeWinner.medicine.id, barcodeWinner);
    conflictParties.set(brandWinner.medicine.id, brandWinner);
    conflictReason = `Conflicting signals: the barcode matches ${barcodeWinner.medicine.brandName}, but the corrected name matches ${brandWinner.medicine.brandName}. Neither is picked automatically — compare both with your packaging.`;
  } else if (
    brandWinner &&
    brandWinner.manufacturerDiffers &&
    manufacturerWinners.some((winner) => winner.medicine.id !== brandWinner.medicine.id)
  ) {
    conflictParties.set(brandWinner.medicine.id, brandWinner);
    for (const winner of manufacturerWinners) conflictParties.set(winner.medicine.id, winner);
    conflictReason = `Conflicting signals: the corrected name matches ${brandWinner.medicine.brandName}, but the manufacturer differs for that record and matches another. Neither is picked automatically — compare with your packaging.`;
  } else if (
    barcodeWinner &&
    barcodeWinner.manufacturerDiffers &&
    manufacturerWinners.some((winner) => winner.medicine.id !== barcodeWinner.medicine.id)
  ) {
    conflictParties.set(barcodeWinner.medicine.id, barcodeWinner);
    for (const winner of manufacturerWinners) conflictParties.set(winner.medicine.id, winner);
    conflictReason = `Conflicting signals: the barcode matches ${barcodeWinner.medicine.brandName}, but the manufacturer differs for that record and matches another. Neither is picked automatically — compare with your packaging.`;
  }
  if (conflictReason) {
    const parties = [...conflictParties.values()].sort((a, b) => b.score - a.score);
    return {
      ...base,
      status: 'uncertain',
      candidates: parties.map((party) => party.medicine),
      candidateDetails: parties.map((party) => toDetail(party, input, normalized)),
      reasons: [conflictReason],
    };
  }

  const [top, runnerUp] = plausible;
  const ocrOnly =
    Boolean(normalized.ocrText) &&
    !normalized.barcode &&
    !normalized.correctedProductName &&
    !normalized.manufacturerCandidate &&
    !normalized.activeIngredientCandidate &&
    !normalized.strengthCandidate;
  const singleOcrWord = ocrOnly && top.ocrMatchedTokens.size <= 1;

  // --- Matched: corroborated single winner with a clear margin. ------
  if (
    !singleOcrWord &&
    isCorroborated(top) &&
    (!runnerUp || top.score - runnerUp.score >= WINNER_MARGIN)
  ) {
    return {
      ...base,
      status: 'matched',
      candidates: [top.medicine],
      candidateDetails: [toDetail(top, input, normalized)],
      reasons: [
        `One catalog record (${top.medicine.brandName}) matches with corroborating details. Matching is not verification — compare the record with your physical packaging before continuing.`,
      ],
    };
  }

  // --- Multiple plausible candidates. --------------------------------
  if (plausible.length > 1) {
    const listed = plausible.slice(0, 5);
    return {
      ...base,
      status: 'multiple_matches',
      candidates: listed.map((evaluation) => evaluation.medicine),
      candidateDetails: listed.map((evaluation) => toDetail(evaluation, input, normalized)),
      reasons: [
        'More than one catalog record plausibly matches the details provided. Select the one that matches your packaging — or none of them.',
      ],
    };
  }

  // --- Single plausible candidate without corroboration. -------------
  const reasons: string[] = [];
  if (singleOcrWord) {
    const word = [...top.ocrMatchedTokens][0] ?? tokenize(input.ocrText ?? '')[0] ?? '';
    reasons.push(
      `Only one OCR word matched${word ? ` ("${word}")` : ''} — insufficient to confirm a medicine.`,
    );
    top.reasons.push('Only one OCR word matched — insufficient on its own');
  } else if (top.barcodeExact && top.strong.size === 1) {
    reasons.push(
      'A barcode match alone does not prove medicine identity — no name or manufacturer detail corroborates it yet.',
    );
    top.reasons.push('Barcode alone is not proof of identity — compare name and packaging');
  } else if (top.brandExact && top.strong.size === 1) {
    reasons.push(
      'The brand name matches, but no manufacturer, ingredient, or barcode detail corroborates it yet.',
    );
  } else {
    reasons.push(
      'Only weak or partial similarity was found — not enough corroboration to call this a match.',
    );
  }
  reasons.push('Compare the candidate with your physical packaging before continuing.');
  return {
    ...base,
    status: 'uncertain',
    candidates: [top.medicine],
    candidateDetails: [toDetail(top, input, normalized)],
    reasons,
  };
}
