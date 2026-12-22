/**
 * Camera barcode scanning hook (PROMPT 06).
 *
 * State machine:
 *   idle ──start──▶ requesting ──stream ok──▶ scanning ──code──▶ result
 *     ▲                  │                        │  ▲              │
 *     │                  ▼                        ▼  │              │ scanAgain
 *     └──── reset ──── denied / no-camera /     stopped ──────────┘
 *                      insecure / error ──retry──▶ requesting
 *
 * Robustness rules:
 * - The first decoded code wins; repeats are ignored until reset
 *   (duplicate guard ref), because ZXing reports the same code on many
 *   consecutive frames.
 * - Per-frame decode failures (NotFound/Checksum/Format exceptions from
 *   ZXing) are normal while aiming and never surface as errors.
 * - Cleanup always stops the ZXing controls AND every media track and
 *   clears the video source: on stop, on result, on camera switch and on
 *   unmount (leaving the route). A generation counter makes a start that
 *   resolves after stop/unmount shut its stream down immediately.
 * - Decoding happens locally in the browser via ZXing; no camera frames
 *   are uploaded by this implementation.
 *
 * The reader is injectable (`createReader`) so tests mock ZXing instead of
 * needing a physical camera.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser';

import { barcodeFormatLabel, createScannerHints } from './scannerFormats';

export type ScannerStatus =
  | 'idle'
  | 'requesting'
  | 'scanning'
  | 'stopped'
  | 'denied'
  | 'no-camera'
  | 'insecure'
  | 'error'
  | 'result';

/** One accepted code, from the camera or from manual entry. */
export interface ScannedCode {
  value: string;
  /** Display format label (e.g. "EAN-13") when the decoder reported one. */
  format?: string;
  source: 'camera' | 'manual';
}

/** Structural subset of a ZXing decode result used by the hook. */
export interface DecodedResultLike {
  getText(): string;
  getBarcodeFormat(): number;
}

export type DecodeCallback = (
  result: DecodedResultLike | undefined,
  error: unknown,
  controls: IScannerControls,
) => void;

/** Structural subset of BrowserMultiFormatReader used by the hook. */
export interface BarcodeReaderLike {
  decodeFromConstraints(
    constraints: MediaStreamConstraints,
    video: HTMLVideoElement,
    callback: DecodeCallback,
  ): Promise<IScannerControls>;
  listVideoInputDevices?: () => Promise<MediaDeviceInfo[]>;
}

export interface UseBarcodeScannerOptions {
  /** Factory for the decoder; defaults to ZXing BrowserMultiFormatReader. */
  createReader?: () => BarcodeReaderLike;
  /**
   * Whether camera access can work here (secure context + mediaDevices).
   * Injectable for tests; defaults to the real browser check.
   */
  checkCameraSupport?: () => boolean;
  /** Called once per accepted code (camera or manual). */
  onResult?: (code: ScannedCode) => void;
}

export interface CameraErrorInfo {
  status: Extract<ScannerStatus, 'denied' | 'no-camera' | 'error'>;
  message: string;
}

/** Map a getUserMedia failure to a distinct, friendly scanner state. */
export function classifyCameraError(error: unknown): CameraErrorInfo {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name: unknown }).name)
      : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return {
        status: 'denied',
        message:
          'Camera permission was denied. Allow camera access in your browser settings, then try again — or enter the barcode manually below.',
      };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return {
        status: 'no-camera',
        message:
          'No usable camera was found on this device. You can still enter the barcode manually below.',
      };
    case 'NotReadableError':
    case 'TrackStartError':
      return {
        status: 'error',
        message:
          'The camera is busy or could not be started — it may be in use by another app. Close that app and try again, or enter the barcode manually below.',
      };
    default:
      return {
        status: 'error',
        message: 'The camera could not be started. Try again, or enter the barcode manually below.',
      };
  }
}

/** Real support check: getUserMedia needs HTTPS or localhost. */
export function isCameraSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (window.isSecureContext === false) return false;
  return Boolean(navigator.mediaDevices?.getUserMedia);
}

function createDefaultReader(): BarcodeReaderLike {
  const reader = new BrowserMultiFormatReader(createScannerHints(), {
    delayBetweenScanAttempts: 150,
    delayBetweenScanSuccess: 500,
  });
  return {
    decodeFromConstraints: (constraints, video, callback) =>
      reader.decodeFromConstraints(constraints, video, callback),
    listVideoInputDevices: () => BrowserMultiFormatReader.listVideoInputDevices(),
  };
}

/** Constraints preferring the rear (environment) camera by default. */
export function cameraConstraints(deviceId?: string): MediaStreamConstraints {
  const size = { width: { ideal: 1280 }, height: { ideal: 720 } };
  return {
    audio: false,
    video: deviceId
      ? { deviceId: { exact: deviceId }, ...size }
      : { facingMode: { ideal: 'environment' }, ...size },
  };
}

/** The MediaStream attached to a video element, if any (mock-friendly). */
function streamOf(video: HTMLVideoElement | null): MediaStream | null {
  const source = video?.srcObject as MediaStream | null | undefined;
  return source && typeof source.getTracks === 'function' ? source : null;
}

export function useBarcodeScanner(options: UseBarcodeScannerOptions = {}) {
  const { createReader = createDefaultReader, checkCameraSupport = isCameraSupported } = options;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  /** Stream captured at start: on unmount the video ref is already null,
      so tracks must be reachable without the element. */
  const streamRef = useRef<MediaStream | null>(null);
  const readerRef = useRef<BarcodeReaderLike | null>(null);
  /** Duplicate guard: true once a code has been accepted, until reset. */
  const acceptedRef = useRef(false);
  /** Generation counter invalidating in-flight starts after stop/unmount. */
  const generationRef = useRef(0);
  const onResultRef = useRef(options.onResult);
  useEffect(() => {
    onResultRef.current = options.onResult;
  }, [options.onResult]);

  const [status, setStatus] = useState<ScannerStatus>(() =>
    checkCameraSupport() ? 'idle' : 'insecure',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ScannedCode | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  /** Stop ZXing controls + every media track and clear the video source. */
  const stopStream = useCallback(() => {
    const video = videoRef.current;
    const stream = streamOf(video) ?? streamRef.current;
    streamRef.current = null;
    const tracks = stream?.getTracks() ?? [];
    const controls = controlsRef.current;
    controlsRef.current = null;
    try {
      controls?.stop();
    } catch {
      // Controls already stopped; tracks below are the real guarantee.
    }
    for (const track of tracks) {
      try {
        track.stop();
      } catch {
        // Track already ended.
      }
    }
    if (video) {
      video.srcObject = null;
    }
  }, []);

  const acceptCode = useCallback(
    (code: ScannedCode) => {
      if (acceptedRef.current) return;
      acceptedRef.current = true;
      generationRef.current += 1;
      stopStream();
      setResult(code);
      setErrorMessage(null);
      setStatus('result');
      onResultRef.current?.(code);
    },
    [stopStream],
  );

  const start = useCallback(
    async (deviceId?: string) => {
      if (!checkCameraSupport()) {
        setStatus('insecure');
        return;
      }
      const video = videoRef.current;
      if (!video) return;

      const generation = ++generationRef.current;
      acceptedRef.current = false;
      setResult(null);
      setErrorMessage(null);
      setStatus('requesting');
      stopStream();

      try {
        readerRef.current ??= createReader();
        const reader = readerRef.current;
        const controls = await reader.decodeFromConstraints(
          cameraConstraints(deviceId),
          video,
          (decoded) => {
            // Per-frame decode errors arrive here too; they are expected
            // while aiming and intentionally ignored.
            if (!decoded) return;
            const value = decoded.getText().trim();
            if (!value) return;
            acceptCode({
              value,
              format: barcodeFormatLabel(decoded.getBarcodeFormat()),
              source: 'camera',
            });
          },
        );

        if (generation !== generationRef.current) {
          // Stopped, reset or unmounted while permission was pending:
          // shut this stream down instead of leaking it.
          try {
            controls.stop();
          } catch {
            // Already stopped.
          }
          stopStream();
          return;
        }

        controlsRef.current = controls;
        streamRef.current = streamOf(video);
        setStatus('scanning');

        // Enumerate cameras only after permission, so labels are real.
        try {
          const list = reader.listVideoInputDevices
            ? await reader.listVideoInputDevices()
            : (await navigator.mediaDevices.enumerateDevices()).filter(
                (device) => device.kind === 'videoinput',
              );
          if (generation === generationRef.current) {
            setDevices(list);
            const activeTrack = streamOf(video)?.getVideoTracks()[0];
            const activeId = activeTrack?.getSettings().deviceId;
            if (activeId && list.some((device) => device.deviceId === activeId)) {
              setSelectedDeviceId(activeId);
            }
          }
        } catch {
          // Enumeration is best-effort; scanning continues with one camera.
        }
      } catch (error) {
        if (generation !== generationRef.current) return;
        stopStream();
        const info = classifyCameraError(error);
        setErrorMessage(info.message);
        setStatus(info.status);
      }
    },
    [acceptCode, checkCameraSupport, createReader, stopStream],
  );

  const stop = useCallback(() => {
    generationRef.current += 1;
    stopStream();
    setStatus((current) =>
      current === 'scanning' || current === 'requesting' ? 'stopped' : current,
    );
  }, [stopStream]);

  /** Clear result + confirmation guard and return to the idle state. */
  const reset = useCallback(() => {
    generationRef.current += 1;
    stopStream();
    acceptedRef.current = false;
    setResult(null);
    setErrorMessage(null);
    setStatus(checkCameraSupport() ? 'idle' : 'insecure');
  }, [checkCameraSupport, stopStream]);

  /** Reset and immediately restart the camera (same selected device). */
  const scanAgain = useCallback(() => {
    reset();
    void start(selectedDeviceId || undefined);
  }, [reset, selectedDeviceId, start]);

  /** Switch camera: restart cleanly with the chosen device. */
  const selectDevice = useCallback(
    (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      void start(deviceId || undefined);
    },
    [start],
  );

  /** Accept a manually entered (already validated/normalized) code. */
  const submitManualCode = useCallback(
    (value: string) => {
      acceptedRef.current = false;
      acceptCode({ value, source: 'manual' });
    },
    [acceptCode],
  );

  // Unmount / route leave: stop controls + tracks, invalidate starts.
  useEffect(() => {
    return () => {
      generationRef.current += 1;
      stopStream();
    };
  }, [stopStream]);

  return {
    videoRef,
    status,
    errorMessage,
    result,
    devices,
    selectedDeviceId,
    start: () => void start(selectedDeviceId || undefined),
    stop,
    reset,
    scanAgain,
    selectDevice,
    submitManualCode,
  };
}
