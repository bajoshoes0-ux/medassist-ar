/**
 * OCR service tests — tesseract.js is mocked; no network, no real worker.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const recognizeMock = vi.fn();
const terminateMock = vi.fn(async () => undefined);
const reinitializeMock = vi.fn(async () => undefined);
let capturedLogger: ((message: { status: string; progress: number }) => void) | undefined;
const createWorkerMock = vi.fn(
  async (
    _langs: string[],
    _oem: number,
    options: { logger: (message: { status: string; progress: number }) => void },
  ) => {
    capturedLogger = options.logger;
    return {
      recognize: recognizeMock,
      terminate: terminateMock,
      reinitialize: reinitializeMock,
    };
  },
);

vi.mock('tesseract.js', () => ({
  default: {
    createWorker: createWorkerMock,
    OEM: { LSTM_ONLY: 1 },
  },
}));

import {
  cancelOcr,
  disposeOcrWorker,
  isOcrBusy,
  OcrBusyError,
  OcrCancelledError,
  recognizePackagingText,
} from './ocrService';

const image = new Blob(['fake'], { type: 'image/png' });

beforeEach(async () => {
  vi.clearAllMocks();
  capturedLogger = undefined;
  await disposeOcrWorker();
});

describe('recognizePackagingText', () => {
  it('returns text + confidence and forwards progress', async () => {
    recognizeMock.mockImplementation(async () => {
      capturedLogger?.({ status: 'recognizing text', progress: 0.5 });
      return { data: { text: 'ParaNova\n500 mg', confidence: 87 } };
    });
    const onProgress = vi.fn();
    const result = await recognizePackagingText(image, ['eng', 'fra'], onProgress);
    expect(result).toEqual({ text: 'ParaNova\n500 mg', confidence: 87 });
    expect(createWorkerMock).toHaveBeenCalledWith(
      ['eng', 'fra'],
      1,
      expect.objectContaining({ logger: expect.any(Function) }),
    );
    expect(onProgress).toHaveBeenCalledWith({ status: 'recognizing text', progress: 0.5 });
    expect(isOcrBusy()).toBe(false);
  });

  it('treats empty OCR text as a normal result', async () => {
    recognizeMock.mockResolvedValue({ data: { text: '', confidence: 0 } });
    await expect(recognizePackagingText(image, ['eng'])).resolves.toEqual({
      text: '',
      confidence: 0,
    });
  });

  it('propagates worker/network failure and allows retry', async () => {
    recognizeMock.mockRejectedValueOnce(new Error('Failed to fetch language data'));
    await expect(recognizePackagingText(image, ['ara'])).rejects.toThrow(/language data/);
    recognizeMock.mockResolvedValue({ data: { text: 'ParaNova', confidence: 90 } });
    await expect(recognizePackagingText(image, ['ara'])).resolves.toMatchObject({
      text: 'ParaNova',
    });
  });

  it('reuses the worker and reinitializes on language change', async () => {
    recognizeMock.mockResolvedValue({ data: { text: 'x', confidence: 1 } });
    await recognizePackagingText(image, ['eng']);
    await recognizePackagingText(image, ['eng']);
    expect(createWorkerMock).toHaveBeenCalledTimes(1);
    expect(reinitializeMock).not.toHaveBeenCalled();
    await recognizePackagingText(image, ['fra', 'ara']);
    expect(reinitializeMock).toHaveBeenCalledWith('fra+ara');
  });

  it('rejects concurrent recognitions', async () => {
    let resolveRecognize: (value: unknown) => void = () => {};
    recognizeMock.mockImplementation(() => new Promise((resolve) => (resolveRecognize = resolve)));
    const first = recognizePackagingText(image, ['eng']);
    await expect(recognizePackagingText(image, ['eng'])).rejects.toBeInstanceOf(OcrBusyError);
    await vi.waitFor(() => expect(recognizeMock).toHaveBeenCalled());
    resolveRecognize({ data: { text: 'done', confidence: 50 } });
    await expect(first).resolves.toMatchObject({ text: 'done' });
  });

  it('cancel terminates the worker and rejects as cancelled', async () => {
    recognizeMock.mockImplementation(() => new Promise(() => {}));
    const pending = recognizePackagingText(image, ['eng']);
    const assertion = expect(pending).rejects.toBeInstanceOf(OcrCancelledError);
    // Let the worker creation/recognition start before cancelling.
    await vi.waitFor(() => expect(recognizeMock).toHaveBeenCalled());
    await cancelOcr();
    await assertion;
    expect(terminateMock).toHaveBeenCalled();
    expect(isOcrBusy()).toBe(false);
  });
});
