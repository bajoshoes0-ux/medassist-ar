import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { arCameraConstraints, classifyArCameraError, useArCamera } from './useArCamera';

function namedError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}

function mockStream() {
  const track = { stop: vi.fn(), kind: 'video' };
  const stream = {
    getTracks: () => [track],
  } as unknown as MediaStream;
  return { stream, track };
}

describe('classifyArCameraError', () => {
  it('maps getUserMedia failures to distinct states', () => {
    expect(classifyArCameraError(namedError('NotAllowedError')).status).toBe('denied');
    expect(classifyArCameraError(namedError('SecurityError')).status).toBe('denied');
    expect(classifyArCameraError(namedError('NotFoundError')).status).toBe('no-camera');
    expect(classifyArCameraError(namedError('OverconstrainedError')).status).toBe('no-camera');
    expect(classifyArCameraError(namedError('NotReadableError')).status).toBe('busy');
    expect(classifyArCameraError(namedError('TrackStartError')).status).toBe('busy');
    expect(classifyArCameraError(new Error('other')).status).toBe('error');
    expect(classifyArCameraError(null).status).toBe('error');
    for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
      expect(classifyArCameraError(namedError(name)).message).toMatch(/preview mode/i);
    }
  });

  it('prefers the rear camera without audio', () => {
    const constraints = arCameraConstraints();
    expect(constraints.audio).toBe(false);
    expect(constraints.video).toMatchObject({ facingMode: { ideal: 'environment' } });
  });
});

describe('useArCamera', () => {
  it('starts, attaches the stream, and stop() stops every track', async () => {
    const { stream, track } = mockStream();
    const getUserMedia = vi.fn(async () => stream);
    const { result } = renderHook(() =>
      useArCamera({ getUserMedia, checkCameraSupport: () => true }),
    );
    const video = document.createElement('video');
    video.play = vi.fn(async () => undefined);
    result.current.videoRef.current = video;

    await act(async () => {
      await result.current.start();
    });
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        video: expect.objectContaining({ facingMode: { ideal: 'environment' } }),
      }),
    );
    expect(result.current.status).toBe('active');
    expect(video.srcObject).toBe(stream);

    act(() => result.current.stop());
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(video.srcObject).toBeNull();
    expect(result.current.status).toBe('idle');
  });

  it('stops tracks on unmount', async () => {
    const { stream, track } = mockStream();
    const { result, unmount } = renderHook(() =>
      useArCamera({ getUserMedia: async () => stream, checkCameraSupport: () => true }),
    );
    await act(async () => {
      await result.current.start();
    });
    expect(result.current.status).toBe('active');
    unmount();
    expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('shuts down a stream that resolves after stop()', async () => {
    const { stream, track } = mockStream();
    let resolveStream: (value: MediaStream) => void = () => undefined;
    const getUserMedia = vi.fn(
      () =>
        new Promise<MediaStream>((resolve) => {
          resolveStream = resolve;
        }),
    );
    const { result } = renderHook(() =>
      useArCamera({ getUserMedia, checkCameraSupport: () => true }),
    );

    let startPromise: Promise<void> = Promise.resolve();
    act(() => {
      startPromise = result.current.start();
    });
    expect(result.current.status).toBe('requesting');
    act(() => result.current.stop());
    await act(async () => {
      resolveStream(stream);
      await startPromise;
    });
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('idle');
  });

  it('reports denied / no-camera / busy distinctly', async () => {
    for (const [name, status] of [
      ['NotAllowedError', 'denied'],
      ['NotFoundError', 'no-camera'],
      ['NotReadableError', 'busy'],
    ] as const) {
      const { result } = renderHook(() =>
        useArCamera({
          getUserMedia: async () => {
            throw namedError(name);
          },
          checkCameraSupport: () => true,
        }),
      );
      await act(async () => {
        await result.current.start();
      });
      expect(result.current.status).toBe(status);
      expect(result.current.errorMessage).toMatch(/preview mode/i);
    }
  });

  it('reports insecure without calling getUserMedia', async () => {
    const getUserMedia = vi.fn(async () => mockStream().stream);
    const { result } = renderHook(() =>
      useArCamera({ getUserMedia, checkCameraSupport: () => false }),
    );
    await act(async () => {
      await result.current.start();
    });
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(result.current.status).toBe('insecure');
    expect(result.current.errorMessage).toMatch(/HTTPS or localhost/);
  });

  it('stops the camera when the tab is hidden', async () => {
    const { stream, track } = mockStream();
    const { result } = renderHook(() =>
      useArCamera({ getUserMedia: async () => stream, checkCameraSupport: () => true }),
    );
    await act(async () => {
      await result.current.start();
    });
    expect(result.current.status).toBe('active');

    Object.defineProperty(document, 'visibilityState', {
      value: 'hidden',
      configurable: true,
    });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('idle');

    Object.defineProperty(document, 'visibilityState', {
      value: 'visible',
      configurable: true,
    });
  });
});
