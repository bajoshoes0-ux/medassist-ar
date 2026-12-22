import { describe, expect, it } from 'vitest';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';

import { validateManualBarcode } from './barcode';
import { barcodeFormatLabel, createScannerHints, SCANNER_FORMATS } from './scannerFormats';

describe('validateManualBarcode', () => {
  it('accepts the example demo barcode and normalizes spaces/hyphens', () => {
    expect(validateManualBarcode('2001000000012')).toEqual({
      ok: true,
      normalized: '2001000000012',
    });
    expect(validateManualBarcode(' 2001 0000-00012 ')).toEqual({
      ok: true,
      normalized: '2001000000012',
    });
  });

  it('rejects empty, too-short, too-long and illegal-character input', () => {
    expect(validateManualBarcode('   ').ok).toBe(false);
    expect(validateManualBarcode('123').ok).toBe(false);
    expect(validateManualBarcode('1'.repeat(65)).ok).toBe(false);
    const illegal = validateManualBarcode('2001.0000!');
    expect(illegal.ok).toBe(false);
    if (!illegal.ok) expect(illegal.error).toMatch(/only letters, digits/i);
  });
});

describe('scanner format configuration', () => {
  it('enables EAN-13, EAN-8, UPC-A, UPC-E, Code 128 and QR Code via hints', () => {
    expect(SCANNER_FORMATS).toEqual([
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
      BarcodeFormat.CODE_128,
      BarcodeFormat.QR_CODE,
    ]);
    const hints = createScannerHints();
    expect(hints.get(DecodeHintType.POSSIBLE_FORMATS)).toEqual(SCANNER_FORMATS);
    expect(hints.get(DecodeHintType.TRY_HARDER)).toBe(true);
  });

  it('labels decoded formats for display', () => {
    expect(barcodeFormatLabel(BarcodeFormat.EAN_13)).toBe('EAN-13');
    expect(barcodeFormatLabel(BarcodeFormat.QR_CODE)).toBe('QR Code');
    expect(barcodeFormatLabel(undefined)).toBeUndefined();
  });
});
