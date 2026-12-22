/**
 * Hook tests with a mocked ZXing reader — no physical camera.
 * @zxing/browser is mocked so the real decoder never loads in tests;
 * behaviour is driven through the injectable reader factory.
 */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BarcodeFormat } from '@zxing/library';

import { barcodeFormatLabel } from './scannerFormats';

vi.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: class {
    static listVideoInputDevices = vi.fn(async () => []);
    decodeFromConstraints = vi.fn(async () => ({ stop: vi.fn() }));
  },
}));

import {
  cameraConstraints,
  classifyCameraError,
  useBarcodeScanner,
  type BarcodeReaderLike,
  type DecodeCallback,
} from './useBarcodeScanner';

interface MockReader {
  reader: BarcodeReaderLike;
  controlsStop: ReturnType<typeof vi.fn>;
  trackStop: ReturnType<typeof vi.fn>;
  emit: (value: string, format?: BarcodeFormat) => void;
  decodeCalls: () => number;
}

function createMockReader({
  failWith,
  devices = [],
}: {
  failWith?: Error;
  devices?: MediaDeviceInfo[];
} = {}): MockReader {
  const controlsStop = vi.fn();
  const trackStop = vi.fn();
  let callback: DecodeCallback | undefined;
  const decodeFromConstraints = vi.fn(
    async (_constraints: MediaStreamConstraints, video: HTMLVideoElement, cb: DecodeCallback) => {
      if (failWith) throw failWith;
      callback = cb;
      const track = {
        stop: trackStop,
        getSettings: () => ({ deviceId: devices[0]?.deviceId }),
      };
      Object.defineProperty(video, 'srcObject', {
        configurable: true,
        writable: true,
        value: {
          getTracks: () => [track],
          getVideoTracks: () => [track],
        },
      });
      return { stop: controlsStop };
    },
  );
  return {
    reader: {
      decodeFromConstraints,
      listVideoInputDevices: vi.fn(async () => devices),
      formatLabel: (format: number) => barcodeFormatLabel(format),
    },
    controlsStop,
    trackStop,
    emit: (value, format = BarcodeFormat.EAN_13) => {
      act(() => {
        callback?.({ getText: () => value, getBarcodeFormat: () => format }, undefined, {
          stop: controlsStop,
        });
      });
    },
    decodeCalls: () => decodeFromConstraints.mock.calls.length,
  };
}

function Harness({ mock, supported = true }: { mock: MockReader; supported?: boolean }) {
  const { videoRef, status, result, devices, start, stop, reset, selectDevice } = useBarcodeScanner(
    {
      createReader: () => mock.reader,
      checkCameraSupport: () => supported,
    },
  );
  return (
    <div>
      <video ref={videoRef} aria-label="preview" />
      <p data-testid="status">{status}</p>
      <p data-testid="result">{result ? `${result.value}|${result.format ?? ''}` : 'none'}</p>
      <p data-testid="devices">{devices.length}</p>
      <button onClick={start}>start</button>
      <button onClick={stop}>stop</button>
      <button onClick={reset}>reset</button>
      <button onClick={() => selectDevice('cam-2')}>switch</button>
    </div>
  );
}

function namedError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}

describe('useBarcodeScanner', () => {
  it('starts scanning, accepts the first code and ignores duplicates until reset', async () => {
    const mock = createMockReader();
    render(<Harness mock={mock} />);
    expect(screen.getByTestId('status')).toHaveTextContent('idle');

    fireEvent.click(screen.getByRole('button', { name: 'start' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('scanning'));

    mock.emit('2001000000012');
    expect(screen.getByTestId('status')).toHaveTextContent('result');
    expect(screen.getByTestId('result')).toHaveTextContent('2001000000012|EAN-13');
    // Result stops the camera: controls + tracks.
    expect(mock.controlsStop).toHaveBeenCalled();
    expect(mock.trackStop).toHaveBeenCalled();

    // Duplicate guard: a second decode is ignored.
    mock.emit('9999999999999');
    expect(screen.getByTestId('result')).toHaveTextContent('2001000000012|EAN-13');

    fireEvent.click(screen.getByRole('button', { name: 'reset' }));
    expect(screen.getByTestId('status')).toHaveTextContent('idle');
    expect(screen.getByTestId('result')).toHaveTextContent('none');
  });

  it('maps permission denial and missing camera to distinct states', async () => {
    const denied = createMockReader({ failWith: namedError('NotAllowedError') });
    const { unmount } = render(<Harness mock={denied} />);
    fireEvent.click(screen.getByRole('button', { name: 'start' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('denied'));
    unmount();

    const missing = createMockReader({ failWith: namedError('NotFoundError') });
    render(<Harness mock={missing} />);
    fireEvent.click(screen.getByRole('button', { name: 'start' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('no-camera'));
  });

  it('reports the insecure state when camera support is unavailable', () => {
    const mock = createMockReader();
    render(<Harness mock={mock} supported={false} />);
    expect(screen.getByTestId('status')).toHaveTextContent('insecure');
    fireEvent.click(screen.getByRole('button', { name: 'start' }));
    expect(mock.decodeCalls()).toBe(0);
  });

  it('stops controls and tracks on unmount', async () => {
    const mock = createMockReader();
    const { unmount } = render(<Harness mock={mock} />);
    fireEvent.click(screen.getByRole('button', { name: 'start' }));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('scanning'));

    unmount();
    expect(mock.controlsStop).toHaveBeenCalled();
    expect(mock.trackStop).toHaveBeenCalled();
  });

  it('enumerates cameras after permission and restarts cleanly on switch', async () => {
    const devices = [
      { deviceId: 'cam-1', kind: 'videoinput', label: 'Back camera', groupId: 'g1' },
      { deviceId: 'cam-2', kind: 'videoinput', label: 'Front camera', groupId: 'g1' },
    ] as MediaDeviceInfo[];
    const mock = createMockReader({ devices });
    render(<Harness mock={mock} />);
    fireEvent.click(screen.getByRole('button', { name: 'start' }));
    await waitFor(() => expect(screen.getByTestId('devices')).toHaveTextContent('2'));

    fireEvent.click(screen.getByRole('button', { name: 'switch' }));
    await waitFor(() => expect(mock.decodeCalls()).toBe(2));
    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('scanning'));
    expect(mock.controlsStop).toHaveBeenCalled();
  });
});

describe('classifyCameraError / cameraConstraints', () => {
  it('classifies busy and generic failures distinctly', () => {
    expect(classifyCameraError(namedError('NotReadableError')).status).toBe('error');
    expect(classifyCameraError(namedError('NotReadableError')).message).toMatch(/busy/i);
    expect(classifyCameraError(namedError('OverconstrainedError')).status).toBe('no-camera');
    expect(classifyCameraError(new Error('boom')).message).toMatch(/could not be started/i);
  });

  it('prefers the rear camera by default and pins a chosen device', () => {
    expect(cameraConstraints()).toMatchObject({
      audio: false,
      video: { facingMode: { ideal: 'environment' } },
    });
    expect(cameraConstraints('cam-2')).toMatchObject({
      video: { deviceId: { exact: 'cam-2' } },
    });
  });
});
