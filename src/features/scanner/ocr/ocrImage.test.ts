import { describe, expect, it } from 'vitest';

import {
  computeOcrTargetSize,
  formatFileSize,
  MAX_OCR_IMAGE_BYTES,
  qualityHints,
  validateOcrImageFile,
} from './ocrImage';

describe('validateOcrImageFile', () => {
  it('accepts supported images', () => {
    expect(validateOcrImageFile({ name: 'box.png', type: 'image/png', size: 1000 }).ok).toBe(true);
    expect(validateOcrImageFile({ name: 'box.JPG', type: '', size: 1000 }).ok).toBe(true);
  });

  it('rejects unsupported formats distinctly', () => {
    const result = validateOcrImageFile({ name: 'box.heic', type: 'image/heic', size: 1000 });
    expect(result.ok).toBe(false);
    expect(result.errorKind).toBe('unsupported');
    expect(validateOcrImageFile({ name: 'notes.pdf', type: 'application/pdf', size: 10 }).ok).toBe(
      false,
    );
  });

  it('rejects oversize and empty files distinctly', () => {
    const big = validateOcrImageFile({
      name: 'box.png',
      type: 'image/png',
      size: MAX_OCR_IMAGE_BYTES + 1,
    });
    expect(big.errorKind).toBe('too-large');
    expect(validateOcrImageFile({ name: 'box.png', type: 'image/png', size: 0 }).errorKind).toBe(
      'empty-file',
    );
  });
});

describe('computeOcrTargetSize', () => {
  it('caps huge images preserving aspect ratio', () => {
    expect(computeOcrTargetSize(4000, 3000)).toEqual({ width: 2000, height: 1500, scale: 0.5 });
  });

  it('upscales small images at most 2x toward the minimum', () => {
    const size = computeOcrTargetSize(400, 300);
    expect(size).toEqual({ width: 800, height: 600, scale: 2 });
    expect(computeOcrTargetSize(800, 600).width).toBe(1000);
  });

  it('leaves mid-size images unchanged and never returns zero', () => {
    expect(computeOcrTargetSize(1600, 1200)).toEqual({ width: 1600, height: 1200, scale: 1 });
    expect(computeOcrTargetSize(0, 0).width).toBeGreaterThan(0);
  });
});

describe('qualityHints', () => {
  it('hints on dark, washed-out and low-contrast photos (approximate)', () => {
    expect(qualityHints(40, 60).join(' ')).toMatch(/dark/i);
    expect(qualityHints(240, 60).join(' ')).toMatch(/bright|glare/i);
    expect(qualityHints(140, 10).join(' ')).toMatch(/contrast/i);
    expect(qualityHints(140, 60)).toEqual([]);
  });
});

describe('formatFileSize', () => {
  it('formats bytes, KB and MB', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB');
  });
});
