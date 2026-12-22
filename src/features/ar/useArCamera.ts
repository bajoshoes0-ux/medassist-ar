/**
 * Camera stream hook for the AR stage (PROMPT 10).
 *
 * Unlike the scanner, this hook does no decoding and no per-frame work:
 * it only owns a `getUserMedia` video stream (rear camera preferred) that
 * the stage renders under the 2D overlays. The camera is a backdrop —
 * nothing in this view identifies packaging.
 *
 * State machine:
 *   idle ──start──▶ requesting ──stream ok──▶ active
 *     ▲                  │
 *     └──── stop ────────┴──▶ denied / no-camera / insecure / busy / error
 *   (every failure state keeps the non-AR preview fallback interactive;
 *    start can be retried from any of them)
 *
 * Cleanup guarantees: tracks are stopped and the video source cleared on
 * stop/Close AR, on unmount (leaving the route), and when the tab is
 * hidden (visibilitychange). A generation counter makes a start that
 * resolves after stop/unmount shut its stream down immediately.
 *
 * `getUserMedia` and the support check are injectable so tests mock
 * mediaDevices instead of needing a physical camera.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export type ArCameraStatus =
  'idle' | 'requesting' | 'active' | 'denied' | 'no-camera' | 'insecure' | 'busy' | 'error';

export interface ArCameraErrorInfo {
  status: Extract<ArCameraStatus, 'denied' | 'no-camera' | 'busy' | 'error'>;
  message: string;
}

/** Map a getUserMedia failure to a distinct, friendly AR state. */
export function classifyArCameraError(error: unknown): ArCameraErrorInfo {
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
          'Camera permission was denied. You can keep exploring the overlays in preview mode, or allow camera access in your browser settings and try again.',
      };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return {
        status: 'no-camera',
        message:
          'No usable camera was found on this device. The overlays below still work in preview mode.',
      };
    case 'NotReadableError':
    case 'TrackStartError':
      return {
        status: 'busy',
        message:
          'The camera is busy or could not be started — it may be in use by another app. Close that app and try again, or keep using preview mode.',
      };
    default:
      return {
        status: 'error',
        message: 'The camera could not be started. Try again, or keep using preview mode.',
      };
  }
}

export const AR_INSECURE_MESSAGE =
  'Camera access needs a secure connection (HTTPS or localhost), so the camera cannot start here. The overlays below still work in preview mode.';

/** Real support check: getUserMedia needs HTTPS or localhost. */
export function isArCameraSupported(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (window.isSecureContext === false) return false;
  return Boolean(navigator.mediaDevices?.getUserMedia);
}

export type GetUserMediaFn = (constraints: MediaStreamConstraints) => Promise<MediaStream>;

export interface UseArCameraOptions {
  /** Injectable getUserMedia; defaults to navigator.mediaDevices. */
  getUserMedia?: GetUserMediaFn;
  /** Injectable support check (secure context + mediaDevices). */
  checkCameraSupport?: () => boolean;
}

function defaultGetUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia(constraints);
}

/** Constraints preferring the rear (environment) camera. */
export function arCameraConstraints(): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      facingMode: { ideal: 'environment' },
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  };
}

export function useArCamera(options: UseArCameraOptions = {}) {
  const { getUserMedia = defaultGetUserMedia, checkCameraSupport = isArCameraSupported } = options;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  /** Stream captured at start: on unmount the video ref is already null,
      so tracks must be reachable without the element. */
  const streamRef = useRef<MediaStream | null>(null);
  /** Generation counter invalidating in-flight starts after stop/unmount. */
  const generationRef = useRef(0);
  const statusRef = useRef<ArCameraStatus>('idle');

  const [status, setStatus] = useState<ArCameraStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateStatus = useCallback((next: ArCameraStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  /** Stop every media track and clear the video source. */
  const stopStream = useCallback(() => {
    const stream = streamRef.current;
    streamRef.current = null;
    if (stream) {
      for (const track of stream.getTracks()) {
        try {
          track.stop();
        } catch {
          // Track already ended.
        }
      }
    }
    const video = videoRef.current;
    if (video) {
      const attached = video.srcObject as MediaStream | null;
      if (attached && attached !== stream && typeof attached.getTracks === 'function') {
        for (const track of attached.getTracks()) {
          try {
            track.stop();
          } catch {
            // Track already ended.
          }
        }
      }
      video.srcObject = null;
    }
  }, []);

  const stop = useCallback(() => {
    generationRef.current += 1;
    stopStream();
    setErrorMessage(null);
    updateStatus('idle');
  }, [stopStream, updateStatus]);

  const start = useCallback(async () => {
    if (!checkCameraSupport()) {
      setErrorMessage(AR_INSECURE_MESSAGE);
      updateStatus('insecure');
      return;
    }
    const generation = ++generationRef.current;
    stopStream();
    setErrorMessage(null);
    updateStatus('requesting');

    try {
      const stream = await getUserMedia(arCameraConstraints());
      if (generation !== generationRef.current) {
        // Stopped/unmounted while the permission prompt was open: shut the
        // freshly granted stream down immediately, never leave it running.
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // Track already ended.
          }
        }
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        // Autoplay of a muted inline stream; a rejection (rare) must not
        // surface as an unhandled error — the overlays still work.
        try {
          await video.play();
        } catch {
          // The stream stays attached; the browser may start it on tap.
        }
      }
      if (generation !== generationRef.current) return;
      updateStatus('active');
    } catch (error) {
      if (generation !== generationRef.current) return;
      const info = classifyArCameraError(error);
      setErrorMessage(info.message);
      updateStatus(info.status);
    }
  }, [checkCameraSupport, getUserMedia, stopStream, updateStatus]);

  // Pause/stop cleanly when the tab is hidden: no camera running in the
  // background. The user can re-activate when they return.
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && statusRef.current === 'active') {
        stop();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [stop]);

  // Unmount (leaving the route) always stops the stream.
  useEffect(() => {
    return () => {
      generationRef.current += 1;
      stopStream();
    };
  }, [stopStream]);

  return { status, errorMessage, videoRef, start, stop };
}
