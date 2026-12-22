/**
 * Pure text normalization for medicine matching (PROMPT 08).
 *
 * Rules (documented in docs/ARCHITECTURE.md):
 * - lowercase, trim, collapse internal whitespace;
 * - fold Latin accents/diacritics (French packaging: "cétirizine" and
 *   "cetirizine" compare equal; œ→oe, æ→ae);
 * - strip punctuation to spaces (hyphens, slashes, dots, …);
 * - Arabic text is preserved gracefully: Arabic letters are kept as-is
 *   (only vowel marks/tatweel are removed), never transliterated or
 *   dropped, so Arabic input simply compares as Arabic;
 * - barcodes keep only their significant characters (spaces/hyphens
 *   ignored, uppercased) so EAN/UPC digits and Code 128 / QR values
 *   compare consistently.
 *
 * Normalization is for comparison only — original input (especially raw
 * OCR text) is always preserved verbatim in the match result.
 */

/** Latin ligatures NFD does not decompose. */
const LIGATURES: Record<string, string> = { œ: 'oe', æ: 'ae', ß: 'ss', ø: 'o', đ: 'd', ł: 'l' };

export function normalizeText(value: string): string {
  const lowered = value.toLowerCase();
  const expanded = [...lowered].map((char) => LIGATURES[char] ?? char).join('');
  return (
    expanded
      .normalize('NFD')
      // Strip combining marks: Latin accents and Arabic vowel marks.
      // Arabic base letters themselves are untouched.
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
      .normalize('NFC')
      // Punctuation/symbols become spaces; letters (any script) and
      // digits are kept.
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .replace(/\s+/g, ' ')
  );
}

/** Normalized word tokens of a value (empty array for blank input). */
export function tokenize(value: string): string[] {
  const normalized = normalizeText(value);
  return normalized ? normalized.split(' ') : [];
}

/** Barcode comparison form: separators ignored, uppercased. */
export function normalizeBarcodeValue(value: string): string {
  return value.replace(/[\s-]/g, '').trim().toUpperCase();
}

/**
 * Strength comparison form: "500 mg", "500mg" and "500 MG" are equal;
 * "125 mg/5 ml" becomes "125mg5ml". Comparison only — strength text is
 * packaging text, never a dosage instruction.
 */
export function normalizeStrength(value: string): string {
  return normalizeText(value).replace(/\s+/g, '');
}
