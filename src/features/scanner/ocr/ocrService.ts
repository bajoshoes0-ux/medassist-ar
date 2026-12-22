/**
 * Tesseract.js OCR service (PROMPT 07).
 *
 * Lazy by construction: this module is only reached from the OCR tab,
 * and `tesseract.js` itself is loaded with a dynamic import on the
 * first recognition, so it never lands in the main/dashboard/catalog
 * chunks. With Tesseract.js defaults the worker script, WASM core and
 * language data are fetched from the jsDelivr CDN on first use (then
 * cached by the browser/Tesseract), so the first OCR run needs a
 * network connection. The image itself is processed locally in a Web
 * Worker — no image leaves the device in this implementation.
 *
 * Worker lifecycle: one worker is created lazily and reused for the
 * session (reinitialized when the language set changes), terminated on
 * cancel/dispose, and concurrent recognitions are rejected.
 */
import type Tesseract from 'tesseract.js';

import type { OcrLanguageCode, OcrProgress, OcrRecognition } from './ocrTypes';

export class OcrBusyError extends Error {
  constructor() {
    super('An OCR recognition is already running.');
    this.name = 'OcrBusyError';
  }
}

export class OcrCancelledError extends Error {
  constructor() {
    super('OCR was cancelled.');
    this.name = 'OcrCancelledError';
  }
}

type Worker = Tesseract.Worker;

let workerPromise: Promise<Worker> | null = null;
let workerLanguagesKey = '';
let busy = false;
let progressListener: ((progress: OcrProgress) => void) | null = null;
let cancelReject: ((error: Error) => void) | null = null;

async function getWorker(languages: OcrLanguageCode[]): Promise<Worker> {
  const key = [...languages].sort().join('+');
  if (!workerPromise) {
    workerLanguagesKey = key;
    workerPromise = (async () => {
      const tesseract = (await import('tesseract.js')).default;
      return tesseract.createWorker(languages, tesseract.OEM.LSTM_ONLY, {
        logger: (message) => {
          progressListener?.({
            status: message.status,
            progress: Math.min(1, Math.max(0, message.progress ?? 0)),
          });
        },
      });
    })();
    // A failed creation (e.g. CDN/network) must not poison later retries.
    workerPromise.catch(() => {
      workerPromise = null;
      workerLanguagesKey = '';
    });
    return workerPromise;
  }
  const worker = await workerPromise;
  if (workerLanguagesKey !== key) {
    await worker.reinitialize(languages.join('+'));
    workerLanguagesKey = key;
  }
  return worker;
}

/**
 * Recognize text in an image. Throws OcrBusyError if a recognition is
 * already running, OcrCancelledError after cancelOcr(), and propagates
 * worker/network/language-load failures for the UI's retry state.
 * Empty text is a normal result, not an error.
 */
export async function recognizePackagingText(
  image: Blob | HTMLCanvasElement | string,
  languages: OcrLanguageCode[],
  onProgress?: (progress: OcrProgress) => void,
): Promise<OcrRecognition> {
  if (busy) throw new OcrBusyError();
  if (languages.length === 0) throw new Error('Select at least one OCR language.');
  busy = true;
  progressListener = onProgress ?? null;
  try {
    const worker = await getWorker(languages);
    const recognition = worker.recognize(image).then((result) => ({
      text: result.data.text ?? '',
      confidence: typeof result.data.confidence === 'number' ? result.data.confidence : null,
    }));
    const cancellation = new Promise<never>((_, reject) => {
      cancelReject = reject;
    });
    return await Promise.race([recognition, cancellation]);
  } finally {
    busy = false;
    progressListener = null;
    cancelReject = null;
  }
}

/** Cancel the running recognition by terminating the worker. */
export async function cancelOcr(): Promise<void> {
  const reject = cancelReject;
  await disposeOcrWorker();
  reject?.(new OcrCancelledError());
}

/** Terminate and forget the worker (mode leave / unmount / cancel). */
export async function disposeOcrWorker(): Promise<void> {
  const pending = workerPromise;
  workerPromise = null;
  workerLanguagesKey = '';
  if (!pending) return;
  try {
    const worker = await pending;
    await worker.terminate();
  } catch {
    // Worker never started or already gone — nothing to clean up.
  }
}

/** Test hook: whether a recognition is currently running. */
export function isOcrBusy(): boolean {
  return busy;
}
