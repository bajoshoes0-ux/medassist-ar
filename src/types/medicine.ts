/**
 * Domain types for structured medication information.
 *
 * These describe data the application will display in later phases.
 * They intentionally contain no dosage recommendation logic: MedAssist AR
 * is an educational prototype and never prescribes or invents dosage.
 */
export interface Medicine {
  id: string;
  name: string;
  activeIngredient?: string;
  form?: string;
  strength?: string;
  manufacturer?: string;
  barcode?: string;
}

export type RecognitionSource = 'barcode' | 'ocr' | 'manual';

export interface RecognitionResult {
  source: RecognitionSource;
  rawText?: string;
  barcodeValue?: string;
  confidence?: number;
  medicine?: Medicine;
}
