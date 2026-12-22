/**
 * OCR image validation, sizing and preprocessing (PROMPT 07).
 *
 * Preprocessing runs locally on a canvas (grayscale + contrast stretch,
 * upscale small images, cap huge ones) and the original preview is kept
 * untouched. Pixel work is bounded by capping the processed size.
 * Brightness/contrast figures are approximate estimates from the same
 * pass — hints only, never a claim of blur detection.
 */

export const MAX_OCR_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ACCEPTED_OCR_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/bmp',
  'image/gif',
] as const;
const ACCEPTED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif'];

export type OcrFileErrorKind = 'unsupported' | 'too-large' | 'empty-file';

export interface OcrFileValidation {
  ok: boolean;
  errorKind?: OcrFileErrorKind;
  message?: string;
}

/** Validate type/extension and size before any decoding is attempted. */
export function validateOcrImageFile(file: {
  name: string;
  type: string;
  size: number;
}): OcrFileValidation {
  if (file.size === 0) {
    return {
      ok: false,
      errorKind: 'empty-file',
      message: 'That file is empty. Choose another image.',
    };
  }
  if (file.size > MAX_OCR_IMAGE_BYTES) {
    return {
      ok: false,
      errorKind: 'too-large',
      message: `That image is ${formatFileSize(file.size)} — the limit is ${formatFileSize(MAX_OCR_IMAGE_BYTES)}. Take a closer photo or choose a smaller image.`,
    };
  }
  const typeOk = (ACCEPTED_OCR_IMAGE_TYPES as readonly string[]).includes(file.type);
  const lowerName = file.name.toLowerCase();
  const extOk = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  // Some pickers report an empty type; fall back to the extension then.
  if (!typeOk && !(file.type === '' && extOk)) {
    return {
      ok: false,
      errorKind: 'unsupported',
      message:
        'That file type is not supported for OCR. Use a PNG, JPEG, WebP, BMP or GIF image (HEIC photos need converting first).',
    };
  }
  return { ok: true };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Processed-image bounds: enough resolution for OCR, bounded pixel work. */
export const OCR_MAX_DIMENSION = 2000;
export const OCR_MIN_DIMENSION = 1000;

export interface OcrTargetSize {
  width: number;
  height: number;
  scale: number;
}

/**
 * Sizing logic (pure/testable): cap the longest side at
 * OCR_MAX_DIMENSION, upscale small images toward OCR_MIN_DIMENSION
 * (at most 2×), preserve aspect ratio, never return zero.
 */
export function computeOcrTargetSize(width: number, height: number): OcrTargetSize {
  const safeWidth = Math.max(1, Math.round(width) || 1);
  const safeHeight = Math.max(1, Math.round(height) || 1);
  const longest = Math.max(safeWidth, safeHeight);
  let scale = 1;
  if (longest > OCR_MAX_DIMENSION) scale = OCR_MAX_DIMENSION / longest;
  else if (longest < OCR_MIN_DIMENSION) scale = Math.min(2, OCR_MIN_DIMENSION / longest);
  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
    scale,
  };
}

export interface OcrImageQuality {
  /** Approximate mean brightness 0..255. */
  brightness: number;
  /** Approximate grayscale standard deviation (contrast proxy). */
  contrast: number;
  /** Approximate, plain-language hints — not blur detection. */
  hints: string[];
}

export function qualityHints(brightness: number, contrast: number): string[] {
  const hints: string[] = [];
  if (brightness < 70) hints.push('The photo looks dark — try brighter, even lighting.');
  if (brightness > 220)
    hints.push('The photo looks very bright or washed out — avoid glare and direct flash.');
  if (contrast < 25)
    hints.push('Contrast looks low — fill the frame with the packaging and tap to focus.');
  return hints;
}

export interface PreparedOcrImage {
  /** Image handed to Tesseract (preprocessed canvas, or the original file). */
  image: Blob | HTMLCanvasElement;
  width: number | null;
  height: number | null;
  preprocessed: boolean;
  quality: OcrImageQuality | null;
}

export class OcrImageDecodeError extends Error {
  constructor() {
    super('The image could not be decoded. It may be corrupt or in an unsupported format.');
    this.name = 'OcrImageDecodeError';
  }
}

async function decodeImage(file: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      throw new OcrImageDecodeError();
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new OcrImageDecodeError());
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Prepare an image for OCR. With preprocessing on (default) the image is
 * resized per computeOcrTargetSize, converted to grayscale and
 * contrast-stretched on a local canvas. If canvas is unavailable the
 * original file is used unchanged. Decode failure throws
 * OcrImageDecodeError so the UI can show a distinct state.
 */
export async function prepareOcrImage(
  file: File,
  { preprocess = true }: { preprocess?: boolean } = {},
): Promise<PreparedOcrImage> {
  const decoded = await decodeImage(file);
  const naturalWidth = 'naturalWidth' in decoded ? decoded.naturalWidth : decoded.width;
  const naturalHeight = 'naturalHeight' in decoded ? decoded.naturalHeight : decoded.height;
  if (!preprocess) {
    if ('close' in decoded) decoded.close();
    return {
      image: file,
      width: naturalWidth,
      height: naturalHeight,
      preprocessed: false,
      quality: null,
    };
  }
  const target = computeOcrTargetSize(naturalWidth, naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    if ('close' in decoded) decoded.close();
    return {
      image: file,
      width: naturalWidth,
      height: naturalHeight,
      preprocessed: false,
      quality: null,
    };
  }
  ctx.drawImage(decoded, 0, 0, target.width, target.height);
  if ('close' in decoded) decoded.close();

  const imageData = ctx.getImageData(0, 0, target.width, target.height);
  const pixels = imageData.data;
  // First pass: grayscale + brightness/contrast estimate (sampled).
  let sum = 0;
  let sumSquares = 0;
  let samples = 0;
  const gray = new Uint8ClampedArray(target.width * target.height);
  for (let i = 0, p = 0; i < pixels.length; i += 4, p += 1) {
    const value = Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]);
    gray[p] = value;
    if (p % 16 === 0) {
      sum += value;
      sumSquares += value * value;
      samples += 1;
    }
  }
  const brightness = samples ? sum / samples : 0;
  const variance = samples ? Math.max(0, sumSquares / samples - brightness * brightness) : 0;
  const contrast = Math.sqrt(variance);
  // Second pass: gentle contrast stretch around the mean.
  const factor = 1.25;
  for (let i = 0, p = 0; i < pixels.length; i += 4, p += 1) {
    const value = Math.max(
      0,
      Math.min(255, Math.round((gray[p] - brightness) * factor + brightness)),
    );
    pixels[i] = value;
    pixels[i + 1] = value;
    pixels[i + 2] = value;
    pixels[i + 3] = 255;
  }
  ctx.putImageData(imageData, 0, 0);
  return {
    image: canvas,
    width: target.width,
    height: target.height,
    preprocessed: true,
    quality: { brightness, contrast, hints: qualityHints(brightness, contrast) },
  };
}
