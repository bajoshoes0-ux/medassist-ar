/**
 * OCR domain types (PROMPT 07).
 *
 * OCR is text extraction, not medical verification. Everything in this
 * module is unverified until a human compares it with the physical
 * packaging and it is matched against an authoritative record. The demo
 * catalog is NOT authoritative.
 */

/** Tesseract language codes offered in the UI. */
export type OcrLanguageCode = 'eng' | 'fra' | 'ara';

export interface OcrLanguageOption {
  code: OcrLanguageCode;
  label: string;
  note: string;
}

export const OCR_LANGUAGE_OPTIONS: OcrLanguageOption[] = [
  { code: 'eng', label: 'English (eng)', note: 'Best supported by Tesseract.' },
  { code: 'fra', label: 'French (fra)', note: 'Common on Moroccan packaging.' },
  {
    code: 'ara',
    label: 'Arabic (ara)',
    note: 'Arabic OCR is often poor, especially on small or stylised text — check every word.',
  },
];

/**
 * Default eng+fra: Moroccan medicine packaging is commonly French (often
 * with Arabic), while product names and demo data are frequently English.
 * Arabic is opt-in because it slows recognition and is less reliable.
 */
export const DEFAULT_OCR_LANGUAGES: OcrLanguageCode[] = ['eng', 'fra'];

/** Candidate fields proposed by transparent heuristics — all unverified. */
export interface OcrCandidates {
  /** Proposed product/brand name, only if present in the text. */
  productName: string;
  /** Proposed manufacturer line, only if present in the text. */
  manufacturer: string;
  /** Proposed active ingredients, only if labelled/present in the text. */
  activeIngredients: string[];
  /**
   * Strength-like text found on the packaging (e.g. "500 mg"). This is
   * text that was read, never a dosage instruction.
   */
  strength: string;
  /** Remaining visible text that was not assigned to a field. */
  otherText: string;
}

export const EMPTY_OCR_CANDIDATES: OcrCandidates = {
  productName: '',
  manufacturer: '',
  activeIngredients: [],
  strength: '',
  otherText: '',
};

/**
 * Payload handed to the matching step (PROMPT 08 will consume this).
 * `originalText` is the raw OCR output verbatim; `correctedText` and
 * `candidates` carry the user's corrections. All of it stays unverified.
 */
export interface OcrSubmission {
  originalText: string;
  correctedText: string;
  candidates: OcrCandidates;
  languages: OcrLanguageCode[];
}

export interface OcrProgress {
  /** Human-readable Tesseract status, e.g. "recognizing text". */
  status: string;
  /** 0..1 */
  progress: number;
}

export interface OcrRecognition {
  /** Raw OCR text, verbatim (may be empty). */
  text: string;
  /** Tesseract mean confidence 0..100, when reported. Not a safety score. */
  confidence: number | null;
}
