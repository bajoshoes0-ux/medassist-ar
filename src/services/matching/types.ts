/**
 * Medicine identification & matching types (PROMPT 08).
 *
 * Safety framing: matching compares user-provided signals (barcode,
 * OCR text, corrected fields) against catalog records. A match is NOT
 * medical verification: the demo catalog is fictitious and not
 * authoritative, a barcode's presence is not proof of identity, and a
 * single OCR word never confirms a medicine. Nothing here diagnoses,
 * prescribes, or infers dosage/warnings.
 *
 * `confidence` is deliberately OMITTED from every result this engine
 * produces: there is no calibrated data behind any number we could
 * print, and a fabricated percentage would mislead. Candidates are
 * ranked internally by a transparent rule score that is never shown
 * as a confidence or probability; the UI explains matches with plain
 * reasons instead.
 */
import type { Medicine } from '../../types/medicine';

/** Signals the identification engine can compare against the catalog. */
export interface MedicineIdentificationInput {
  /** Scanned or manually entered barcode value. */
  barcode?: string;
  /**
   * Raw OCR text, verbatim. Always preserved in the result as
   * `originalOcrText`; only a normalized copy is compared.
   */
  ocrText?: string;
  /** User-corrected product/brand name (e.g. from OCR candidates). */
  correctedProductName?: string;
  /** User-corrected manufacturer candidate. */
  manufacturerCandidate?: string;
  /**
   * User-corrected active-ingredient candidate. Several ingredients
   * may be comma/semicolon separated.
   */
  activeIngredientCandidate?: string;
  /** Strength-like packaging text (e.g. "500 mg"), never a dose. */
  strengthCandidate?: string;
}

export type MedicineMatchStatus = 'matched' | 'multiple_matches' | 'not_found' | 'uncertain';

/** Normalized echo of the input, so the UI can show what was compared. */
export interface NormalizedIdentificationInput {
  barcode?: string;
  ocrText?: string;
  correctedProductName?: string;
  manufacturerCandidate?: string;
  activeIngredientCandidate?: string;
  strengthCandidate?: string;
}

export type FieldDifferenceOutcome = 'match' | 'differs' | 'not_provided' | 'not_in_catalog';

/** One field-by-field comparison row for the comparison UI. */
export interface FieldDifference {
  field:
    | 'brandName'
    | 'genericName'
    | 'manufacturer'
    | 'form'
    | 'strength'
    | 'activeIngredients'
    | 'barcode'
    | 'verificationStatus';
  label: string;
  /** What the user provided for this field, when anything was. */
  inputValue?: string;
  /** What the catalog record says ("Not available" when absent). */
  catalogValue: string;
  outcome: FieldDifferenceOutcome;
  note: string;
}

/** Per-candidate explanation: why it is listed and how it differs. */
export interface CandidateMatchDetail {
  medicine: Medicine;
  /** Plain-language reasons this candidate is listed. */
  reasons: string[];
  /** Field-by-field differences against the provided input. */
  differences: FieldDifference[];
  /**
   * Internal rule score used only to rank candidates. It is NOT a
   * confidence, probability, or safety score and must never be shown
   * to the user as one.
   */
  internalRankingScore: number;
}

export interface MedicineMatchResult {
  status: MedicineMatchStatus;
  /** Plausible catalog candidates, best-ranked first. */
  candidates: Medicine[];
  /**
   * Intentionally never populated by this engine (see file header):
   * no calibrated confidence exists, so none is invented.
   */
  confidence?: number;
  /** Plain-language explanation of the overall status. */
  reasons: string[];
  /** Per-candidate reasons + differences, aligned with `candidates`. */
  candidateDetails: CandidateMatchDetail[];
  /** Raw OCR text preserved verbatim, when OCR input was provided. */
  originalOcrText?: string;
  /** The input exactly as provided (corrected fields shown in UI). */
  input: MedicineIdentificationInput;
  /** Normalized form of the input that was actually compared. */
  normalizedInput: NormalizedIdentificationInput;
}
