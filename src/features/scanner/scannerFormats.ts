/**
 * Barcode formats the scanner is configured to decode (PROMPT 06).
 *
 * Formats are passed to ZXing through the `POSSIBLE_FORMATS` decode hint,
 * so the decoder only searches for medicine-packaging-relevant symbologies
 * instead of every format ZXing knows.
 *
 * Honest note on UPC: ZXing's EAN-13 reader runs before its UPC-A reader
 * and a UPC-A code is an EAN-13 with a leading zero, so a UPC-A barcode
 * may be reported as format "EAN-13" with a 13-digit value starting with
 * 0. UPC-E is reported as its own format. The value is shown exactly as
 * decoded either way; nothing is reclassified as "verified".
 */
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

/** Formats enabled for camera scanning, in hint order. */
export const SCANNER_FORMATS: BarcodeFormat[] = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.QR_CODE,
];

/** Human-readable labels for the formats we enable (plus fallbacks). */
export const BARCODE_FORMAT_LABELS: Partial<Record<BarcodeFormat, string>> = {
  [BarcodeFormat.EAN_13]: 'EAN-13',
  [BarcodeFormat.EAN_8]: 'EAN-8',
  [BarcodeFormat.UPC_A]: 'UPC-A',
  [BarcodeFormat.UPC_E]: 'UPC-E',
  [BarcodeFormat.CODE_128]: 'Code 128',
  [BarcodeFormat.QR_CODE]: 'QR Code',
};

/** Display label for a decoded format, or undefined when unknown. */
export function barcodeFormatLabel(format: BarcodeFormat | undefined): string | undefined {
  if (format === undefined) return undefined;
  return BARCODE_FORMAT_LABELS[format] ?? BarcodeFormat[format];
}

/**
 * Decode hints for `BrowserMultiFormatReader`: restrict to the scanner
 * formats and spend a little more effort per frame (`TRY_HARDER`), which
 * helps with small or slightly angled packaging barcodes.
 */
export function createScannerHints(): Map<DecodeHintType, unknown> {
  return new Map<DecodeHintType, unknown>([
    [DecodeHintType.POSSIBLE_FORMATS, SCANNER_FORMATS],
    [DecodeHintType.TRY_HARDER, true],
  ]);
}
