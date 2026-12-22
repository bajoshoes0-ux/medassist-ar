/**
 * Pure barcode helpers for manual entry (PROMPT 06).
 *
 * Normalisation reuses the catalog service rule (spaces and hyphens are
 * ignored) so a typed code and a scanned code look up identically.
 */
import { normalizeBarcode } from '../../services/medicineService';

export { normalizeBarcode };

/** Shortest plausible code we accept (EAN-8 is 8; allow shorter Code 128). */
export const MIN_BARCODE_LENGTH = 4;
/** Longest code we accept for manual entry (QR payloads can be longer, but
 * medicine packaging codes are short; this guards against pasted text). */
export const MAX_BARCODE_LENGTH = 64;

export type ManualBarcodeValidation =
  { ok: true; normalized: string } | { ok: false; error: string };

/**
 * Validate a manually typed barcode.
 *
 * Allowed characters are letters, digits, spaces and hyphens (spaces and
 * hyphens are stripped before lookup, matching scanned values). Anything
 * else — punctuation from a pasted sentence, symbols — is rejected with a
 * helpful message instead of silently failing the lookup.
 */
export function validateManualBarcode(input: string): ManualBarcodeValidation {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter the barcode digits printed under the barcode.' };
  }
  if (!/^[A-Za-z0-9\s-]+$/.test(trimmed)) {
    return {
      ok: false,
      error:
        'Barcodes here use only letters, digits, spaces and hyphens. Remove any other characters and try again.',
    };
  }
  const normalized = normalizeBarcode(trimmed);
  if (normalized.length < MIN_BARCODE_LENGTH) {
    return {
      ok: false,
      error: `That code looks too short — enter at least ${MIN_BARCODE_LENGTH} characters, exactly as printed on the packaging.`,
    };
  }
  if (normalized.length > MAX_BARCODE_LENGTH) {
    return {
      ok: false,
      error: `That code is too long — medicine barcodes are at most ${MAX_BARCODE_LENGTH} characters. Check you copied only the barcode value.`,
    };
  }
  return { ok: true, normalized };
}

/** French CIP13 codes start with 3400; CIP7 is 7 digits. */
export function isFrenchCipCode(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  return /^3400\d{9}$/.test(digits) || /^\d{7}$/.test(digits);
}
