/**
 * AR capability detection (PROMPT 10).
 *
 * Detection only — this module never starts a camera, a WebXR session or a
 * 3D viewer. It reports what the current browser/device *could* support so
 * the UI can offer honest options and honest "not available" states:
 *
 * - Camera: `navigator.mediaDevices.getUserMedia` in a secure context
 *   (HTTPS or localhost). Permission itself is only requested when the user
 *   taps "Activate camera".
 * - WebXR: `navigator.xr` presence, plus an async
 *   `isSessionSupported('immersive-ar')` probe. Presence of the API does
 *   not mean an immersive AR session would succeed.
 * - Platform hints for native model viewers: Scene Viewer is an Android
 *   mechanism, AR Quick Look is an iOS mechanism, and <model-viewer> is a
 *   web component that would need to be installed/loaded. These are hints
 *   for future extension points, not claims that a viewer is available.
 *
 * Everything is injectable (`ArCapabilityEnvironment`) so tests can mock
 * `navigator` shapes without a real device.
 */
import type { Medicine } from '../../types/medicine';

export interface XrLike {
  isSessionSupported?: (mode: string) => Promise<boolean>;
}

export interface ArCapabilityEnvironment {
  isSecureContext?: boolean;
  mediaDevices?: { getUserMedia?: unknown } | null;
  xr?: XrLike | null;
  userAgent?: string;
  /** Whether a <model-viewer> element is registered in this document. */
  modelViewerRegistered?: boolean;
}

export type CameraCapabilityReason = 'available' | 'insecure-context' | 'no-media-devices';

export interface ArCapabilities {
  camera: {
    /** getUserMedia exists and the context is secure. Permission unknown. */
    supported: boolean;
    secureContext: boolean;
    reason: CameraCapabilityReason;
  };
  webXr: {
    /** navigator.xr exists. */
    present: boolean;
    /**
     * Result of isSessionSupported('immersive-ar'); null until probed or
     * when the API cannot answer.
     */
    immersiveArSupported: boolean | null;
  };
  platform: {
    isAndroid: boolean;
    isIOS: boolean;
    /** Android Scene Viewer could be offered for a GLB model (future). */
    sceneViewerHint: boolean;
    /** iOS AR Quick Look could be offered for a USDZ model (future). */
    quickLookHint: boolean;
    /** A <model-viewer> element is registered in the document. */
    modelViewerRegistered: boolean;
  };
}

function defaultEnvironment(): ArCapabilityEnvironment {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  return {
    isSecureContext: typeof window !== 'undefined' ? window.isSecureContext : undefined,
    mediaDevices: nav?.mediaDevices ?? null,
    xr: (nav as (Navigator & { xr?: XrLike }) | undefined)?.xr ?? null,
    userAgent: nav?.userAgent ?? '',
    modelViewerRegistered:
      typeof customElements !== 'undefined' && Boolean(customElements.get('model-viewer')),
  };
}

/** Synchronous capability snapshot (WebXR immersive support not yet probed). */
export function detectArCapabilities(
  environment: ArCapabilityEnvironment = defaultEnvironment(),
): ArCapabilities {
  const secureContext = environment.isSecureContext !== false;
  const hasGetUserMedia = typeof environment.mediaDevices?.getUserMedia === 'function';
  const userAgent = environment.userAgent ?? '';
  const isAndroid = /Android/i.test(userAgent);
  // iPadOS Safari reports a Macintosh UA; touch points disambiguate, but a
  // hint is all we need, so the classic iPhone/iPad/iPod check is enough.
  const isIOS = /iPhone|iPad|iPod/i.test(userAgent);

  return {
    camera: {
      supported: secureContext && hasGetUserMedia,
      secureContext,
      reason: !secureContext
        ? 'insecure-context'
        : hasGetUserMedia
          ? 'available'
          : 'no-media-devices',
    },
    webXr: {
      present: Boolean(environment.xr),
      immersiveArSupported: null,
    },
    platform: {
      isAndroid,
      isIOS,
      sceneViewerHint: isAndroid,
      quickLookHint: isIOS,
      modelViewerRegistered: Boolean(environment.modelViewerRegistered),
    },
  };
}

/**
 * Probe WebXR immersive-ar support. Resolves to null (unknown) when the
 * API is absent, lacks isSessionSupported, or throws — never rejects, so
 * the UI can treat "unknown" honestly instead of crashing.
 */
export async function probeWebXrImmersiveAr(
  environment: ArCapabilityEnvironment = defaultEnvironment(),
): Promise<boolean | null> {
  const xr = environment.xr;
  if (!xr || typeof xr.isSessionSupported !== 'function') return null;
  try {
    return await xr.isSessionSupported('immersive-ar');
  } catch {
    return null;
  }
}

/**
 * Whether a record carries a usable 3D model URL. Only http(s) URLs count;
 * demo records have none, so every 3D extension point stays unavailable
 * for them and the UI says so instead of offering a dead button.
 */
export function medicineModelUrl(medicine: Medicine): string | null {
  if (!medicine.modelUrl) return null;
  try {
    const url = new URL(medicine.modelUrl);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}
