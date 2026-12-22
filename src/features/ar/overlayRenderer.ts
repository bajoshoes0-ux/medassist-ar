/**
 * AR overlay renderer architecture (PROMPT 10).
 *
 * The current experience is a camera-based 2D overlay: information cards
 * anchored to the edges/corners of the camera stage. There is no spatial
 * tracking, no object detection and no "lock-on" — the overlays describe
 * the *selected catalog record*, and the camera view is only a backdrop.
 * Identification happens in the Scanner, not here.
 *
 * Extension points (documented, deliberately NOT implemented and with no
 * heavy dependencies installed):
 *
 * - Three.js / WebGL scene renderer: would render a GLB model of the
 *   packaging in a <canvas> over the camera feed. Requires adding the
 *   `three` dependency (lazy-loaded) AND a model URL on the record.
 * - <model-viewer> web component: declarative GLB/USDZ viewer with
 *   built-in AR handoff. Requires loading the component AND a model URL.
 * - Android Scene Viewer: intent/deep-link handoff for a GLB model on
 *   Android. Requires a model URL and an Android device.
 * - iOS AR Quick Look: `<a rel="ar">` handoff for a USDZ model on iOS.
 *   Requires a model URL and an iOS device.
 * - WebXR immersive-ar session: true spatial AR where the browser
 *   supports it. Requires `navigator.xr` immersive-ar support AND a
 *   model/scene to place.
 *
 * A future renderer may only be offered when BOTH conditions hold: the
 * device/browser supports it (see arCapability.ts) and the selected
 * record carries a model URL (`medicine.modelUrl`). Demo records have no
 * model URL, so today every 3D extension point reports unavailable and
 * the UI states "3D model not available for this record".
 *
 * Safety: overlay content is built exclusively from the selected record
 * (`buildOverlayMarkers`). Nothing is annotated from the camera image,
 * and warnings/storage follow the PROMPT 09 rules — listed only for
 * verified records with sourced items, explicit uncertainty otherwise.
 */
import type { Medicine } from '../../types/medicine';
import { NOT_AVAILABLE_IN_RECORD, formatVerificationDate } from '../medicines/medicineRecordText';
import {
  verificationStatusLabel,
  verificationStatusMeaning,
} from '../medicines/verificationStatus';
import { medicineModelUrl, type ArCapabilities } from './arCapability';

export type OverlayMarkerId = 'ingredients' | 'warnings' | 'storage' | 'details';

export interface OverlayMarkerContent {
  id: OverlayMarkerId;
  /** Short marker label shown on the stage (e.g. "Warnings"). */
  label: string;
  /** Card heading when the marker is opened. */
  title: string;
  /** Record-only body lines. Never invented annotations. */
  lines: string[];
  /** True when the card states uncertainty instead of sourced facts. */
  uncertain: boolean;
}

/**
 * Warnings/storage card lines, PROMPT 09 rules: items only for verified
 * records with a non-empty sourced list; otherwise an explicit
 * "no verified … in this record — check the packaging" message. Absence
 * never means the medicine has no warnings/storage requirements.
 */
function verifiedListLines(medicine: Medicine, kind: 'warnings' | 'storage'): OverlayMarkerContent {
  const isWarnings = kind === 'warnings';
  const items = isWarnings ? medicine.warnings : medicine.storageInstructions;
  const label = isWarnings ? 'Warnings' : 'Storage';
  const title = isWarnings ? 'Verified warnings' : 'Verified storage instructions';

  if (medicine.verificationStatus === 'verified' && items.length > 0) {
    const verifiedDate = medicine.lastVerifiedAt
      ? formatVerificationDate(medicine.lastVerifiedAt)
      : null;
    return {
      id: kind,
      label,
      title,
      uncertain: false,
      lines: [
        ...items,
        `From source: ${medicine.sourceName}${verifiedDate ? ` · last verified ${verifiedDate}` : ''}. Always check the packaging leaflet for the full, current text.`,
      ],
    };
  }

  const noun = isWarnings ? 'warnings' : 'storage instructions';
  const requirement = isWarnings ? 'warnings' : 'storage requirements';
  const lead =
    medicine.verificationStatus === 'verified'
      ? `No ${noun} are listed in the verified source for this record.`
      : `No verified ${noun} in this record.`;
  return {
    id: kind,
    label,
    title,
    uncertain: true,
    lines: [
      `${lead} This does not mean the medicine has no ${requirement}. Check the packaging leaflet and ask a pharmacist or healthcare professional.`,
    ],
  };
}

/**
 * Build the four overlay markers for a record. The selected record is the
 * ONLY source: ingredients, warnings, storage and details/source all come
 * from its fields, with honest absence wording where a field is missing.
 */
export function buildOverlayMarkers(medicine: Medicine): OverlayMarkerContent[] {
  const ingredients: OverlayMarkerContent = {
    id: 'ingredients',
    label: 'Ingredients',
    title: 'Active ingredients',
    uncertain: medicine.activeIngredients.length === 0,
    lines:
      medicine.activeIngredients.length > 0
        ? [
            ...medicine.activeIngredients,
            'As listed in the selected record. Check the packaging for the full composition.',
          ]
        : [
            `${NOT_AVAILABLE_IN_RECORD}. Check the packaging leaflet — the app never guesses ingredients.`,
          ],
  };

  const verifiedDate = medicine.lastVerifiedAt
    ? formatVerificationDate(medicine.lastVerifiedAt)
    : null;
  const details: OverlayMarkerContent = {
    id: 'details',
    label: 'Details / Source',
    title: 'Details & source',
    uncertain: medicine.verificationStatus !== 'verified',
    lines: [
      `Brand: ${medicine.brandName}`,
      `Generic name: ${medicine.genericName}`,
      `Manufacturer: ${medicine.manufacturer}`,
      `Form: ${medicine.form}`,
      `Packaging strength: ${medicine.strength ?? NOT_AVAILABLE_IN_RECORD} (strength printed on the packaging — not an instruction on how much to take)`,
      `Barcode: ${medicine.barcode ?? NOT_AVAILABLE_IN_RECORD}`,
      `Source: ${medicine.sourceName.trim() ? medicine.sourceName : NOT_AVAILABLE_IN_RECORD}`,
      `Verification: ${verificationStatusLabel(medicine.verificationStatus)}${verifiedDate ? ` · last verified ${verifiedDate}` : ' · not verified / no verification date'}`,
      verificationStatusMeaning(medicine.verificationStatus),
    ],
  };

  return [
    ingredients,
    verifiedListLines(medicine, 'warnings'),
    verifiedListLines(medicine, 'storage'),
    details,
  ];
}

/** Availability of one renderer for a given device + record. */
export interface RendererAvailability {
  id: ArRendererId;
  label: string;
  available: boolean;
  /** Why it is (un)available, in plain language for the capability panel. */
  reason: string;
}

export type ArRendererId =
  'overlay-2d' | 'three-js' | 'model-viewer' | 'scene-viewer' | 'quick-look' | 'webxr';

/**
 * Renderer/overlay interface. The 2D overlay renderer is the only
 * implementation today; future renderers implement the same shape and are
 * only offered when `availability()` reports them available.
 */
export interface ArOverlayRenderer {
  id: ArRendererId;
  label: string;
  availability(capabilities: ArCapabilities, medicine: Medicine): RendererAvailability;
}

/** Current implementation: 2D markers/cards over the camera stage. */
export const Overlay2DRenderer: ArOverlayRenderer = {
  id: 'overlay-2d',
  label: '2D overlay (current)',
  availability: () => ({
    id: 'overlay-2d',
    label: '2D overlay (current)',
    available: true,
    reason:
      'Always available: markers and cards over the camera view, or over the preview stage when the camera is off. No spatial tracking.',
  }),
};

const NO_MODEL = '3D model not available for this record.';

function modelGate(medicine: Medicine): string | null {
  return medicineModelUrl(medicine) ? null : NO_MODEL;
}

/** Documented extension points. None of these render anything today. */
export const arExtensionRenderers: ArOverlayRenderer[] = [
  {
    id: 'three-js',
    label: 'Three.js 3D scene',
    availability: (_capabilities, medicine) => ({
      id: 'three-js',
      label: 'Three.js 3D scene',
      available: false,
      reason:
        modelGate(medicine) ??
        'Not installed: would need the three dependency (lazy-loaded) and a GLB model URL on the record.',
    }),
  },
  {
    id: 'model-viewer',
    label: '<model-viewer>',
    availability: (capabilities, medicine) => ({
      id: 'model-viewer',
      label: '<model-viewer>',
      available: false,
      reason:
        modelGate(medicine) ??
        (capabilities.platform.modelViewerRegistered
          ? 'Component present, but this viewer is not wired up yet.'
          : 'Component not loaded: would need the model-viewer web component and a model URL on the record.'),
    }),
  },
  {
    id: 'scene-viewer',
    label: 'Android Scene Viewer',
    availability: (capabilities, medicine) => ({
      id: 'scene-viewer',
      label: 'Android Scene Viewer',
      available: false,
      reason:
        modelGate(medicine) ??
        (capabilities.platform.sceneViewerHint
          ? 'Android device hint present, but Scene Viewer handoff is not wired up yet.'
          : 'Needs an Android device and a GLB model URL on the record.'),
    }),
  },
  {
    id: 'quick-look',
    label: 'iOS AR Quick Look',
    availability: (capabilities, medicine) => ({
      id: 'quick-look',
      label: 'iOS AR Quick Look',
      available: false,
      reason:
        modelGate(medicine) ??
        (capabilities.platform.quickLookHint
          ? 'iOS device hint present, but Quick Look handoff is not wired up yet.'
          : 'Needs an iOS device and a USDZ model URL on the record.'),
    }),
  },
  {
    id: 'webxr',
    label: 'WebXR immersive AR',
    availability: (capabilities, medicine) => ({
      id: 'webxr',
      label: 'WebXR immersive AR',
      available: false,
      reason:
        modelGate(medicine) ??
        (capabilities.webXr.immersiveArSupported
          ? 'Browser reports immersive-ar support, but no WebXR scene is implemented yet.'
          : 'Needs a browser/device with WebXR immersive-ar support and a model to place.'),
    }),
  },
];

/** Availability of the current renderer plus every extension point. */
export function rendererAvailabilities(
  capabilities: ArCapabilities,
  medicine: Medicine,
): RendererAvailability[] {
  return [
    Overlay2DRenderer.availability(capabilities, medicine),
    ...arExtensionRenderers.map((renderer) => renderer.availability(capabilities, medicine)),
  ];
}
