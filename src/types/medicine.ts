/**
 * Domain types for structured medication information (PROMPT 05).
 *
 * These types describe data the application displays. They intentionally
 * contain no dosage recommendation logic: MedAssist AR is an educational
 * prototype and never diagnoses, prescribes, or invents dosage.
 *
 * Safety rules encoded in the model:
 * - `warnings` and `storageInstructions` may only be presented as fact for
 *   records whose `verificationStatus` is `"verified"`. Demo and unverified
 *   records must show an explicit "not verified" state instead.
 * - Optional fields (`strength`, `barcode`, `description`, `sourceUrl`,
 *   `lastVerifiedAt`) are never inferred when absent — the UI shows
 *   "Not available" rather than guessing.
 */

/** How much trust the UI may place in a medicine record. */
export type VerificationStatus = 'verified' | 'demo' | 'unverified';

export interface Medicine {
  id: string;
  /** Product/brand name as printed on the packaging. */
  brandName: string;
  /** Generic (INN-style) name of the medicine. */
  genericName: string;
  manufacturer: string;
  activeIngredients: string[];
  /** Dosage form, e.g. "Tablet", "Capsule", "Syrup", "Cream", "Drops". */
  form: string;
  /** Strength as printed on the packaging, when known. Never inferred. */
  strength?: string;
  /** Barcode value (e.g. EAN-13) printed on the packaging, when known. */
  barcode?: string;
  /** Neutral, sourced description. Never dosage or usage instructions. */
  description?: string;
  /**
   * Safety warnings from a verified source. Empty unless verified —
   * demo/unverified records must never carry invented warnings.
   */
  warnings: string[];
  /** Storage instructions from a verified source. Empty unless verified. */
  storageInstructions: string[];
  /** Human-readable attribution for this record's data. */
  sourceName: string;
  sourceUrl?: string;
  /** ISO date (yyyy-mm-dd) the record was last checked against its source. */
  lastVerifiedAt?: string;
  verificationStatus: VerificationStatus;
  /** Whether the user saved this medicine (dashboard statistic). */
  saved?: boolean;
  /**
   * Optional http(s) URL of a 3D packaging model (GLB/USDZ) for future AR
   * renderers (PROMPT 10 extension points). Absent on every demo record;
   * 3D viewers may only be offered when this is present AND the device
   * supports them. Never inferred.
   */
  modelUrl?: string;
}

export type RecognitionSource = 'barcode' | 'ocr' | 'manual';

export interface RecognitionResult {
  source: RecognitionSource;
  rawText?: string;
  barcodeValue?: string;
  confidence?: number;
  medicine?: Medicine;
}
