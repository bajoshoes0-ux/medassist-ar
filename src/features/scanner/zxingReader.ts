/**
 * Real ZXing decoder factory (PROMPT 13: lazy chunk).
 *
 * This module is the ONLY production importer of `@zxing/browser` /
 * `@zxing/library` (via scannerFormats), and `useBarcodeScanner` reaches
 * it through a dynamic import when the user presses "Start scanning" —
 * so the ~500 kB decoder is never downloaded for the dashboard, the
 * catalog, manual entry, or OCR mode. Decoding stays fully local; no
 * camera frames are uploaded.
 */
import { BrowserMultiFormatReader } from '@zxing/browser';

import { barcodeFormatLabel, createScannerHints } from './scannerFormats';
import type { BarcodeReaderLike } from './useBarcodeScanner';

export function createZxingReader(): BarcodeReaderLike {
  const reader = new BrowserMultiFormatReader(createScannerHints(), {
    delayBetweenScanAttempts: 150,
    delayBetweenScanSuccess: 500,
  });
  return {
    decodeFromConstraints: (constraints, video, callback) =>
      reader.decodeFromConstraints(constraints, video, callback),
    listVideoInputDevices: () => BrowserMultiFormatReader.listVideoInputDevices(),
    formatLabel: (format) => barcodeFormatLabel(format),
  };
}
