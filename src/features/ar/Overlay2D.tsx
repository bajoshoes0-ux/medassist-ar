/**
 * 2D overlay renderer for the AR stage (PROMPT 10).
 *
 * Renders the product label and four edge/corner markers (Ingredients,
 * Warnings, Storage, Details / Source) over either the live camera video
 * or the neutral preview stage. This is deliberately NOT spatial AR:
 * markers are fixed to the stage edges, nothing is detected or tracked in
 * the camera image, and every word comes from the selected record via
 * `buildOverlayMarkers`.
 *
 * Accessibility: markers are real buttons (>= 44px) with `aria-expanded`
 * and `aria-pressed`; one card opens at a time; opening moves focus to the
 * card's close button, closing (button or Escape) returns focus to the
 * marker. Panels are light and translucent with backdrop blur so text
 * stays readable over video.
 */
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { Link } from 'react-router';
import { FlaskConical, Info, PackageCheck, TriangleAlert, X, type LucideIcon } from 'lucide-react';

import { Badge } from '../../components/ui/Badge';
import type { Medicine } from '../../types/medicine';
import { cn } from '../../utils/cn';
import { VerificationBadge } from '../medicines/VerificationBadge';
import { buildOverlayMarkers, type OverlayMarkerId } from './overlayRenderer';

const markerIcons: Record<OverlayMarkerId, LucideIcon> = {
  ingredients: FlaskConical,
  warnings: TriangleAlert,
  storage: PackageCheck,
  details: Info,
};

/** Fixed edge/corner anchoring — no tracking, by design. */
const markerPositions: Record<OverlayMarkerId, string> = {
  ingredients: 'left-3 top-[34%] sm:left-4',
  warnings: 'right-3 top-[34%] sm:right-4',
  storage: 'left-3 bottom-24 sm:left-4',
  details: 'right-3 bottom-24 sm:right-4',
};

/** Neutral illustrated package for the camera-off preview stage. */
function PreviewIllustration() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 300"
      className="h-56 w-auto opacity-70 sm:h-72"
      role="presentation"
    >
      <rect x="35" y="30" width="170" height="240" rx="14" fill="#ffffff" fillOpacity="0.75" />
      <rect x="35" y="30" width="170" height="52" rx="14" fill="#2a9d8f" fillOpacity="0.55" />
      <rect x="58" y="108" width="124" height="16" rx="8" fill="#217c73" fillOpacity="0.45" />
      <rect x="58" y="140" width="88" height="12" rx="6" fill="#738583" fillOpacity="0.45" />
      <rect x="58" y="166" width="104" height="12" rx="6" fill="#738583" fillOpacity="0.35" />
      <rect x="58" y="210" width="52" height="36" rx="6" fill="#a8dccf" fillOpacity="0.8" />
      <rect x="122" y="210" width="60" height="10" rx="5" fill="#738583" fillOpacity="0.35" />
      <rect x="122" y="230" width="44" height="10" rx="5" fill="#738583" fillOpacity="0.3" />
    </svg>
  );
}

export interface Overlay2DProps {
  medicine: Medicine;
  /** True while the live camera stream is showing under the overlays. */
  cameraActive: boolean;
  /** Video element owned by useArCamera; always rendered so the stream
      can attach before the status flips to active. */
  videoRef: RefObject<HTMLVideoElement | null>;
}

export function Overlay2D({ medicine, cameraActive, videoRef }: Overlay2DProps) {
  const markers = buildOverlayMarkers(medicine);
  const [openMarker, setOpenMarker] = useState<OverlayMarkerId | null>(null);
  const markerRefs = useRef<Partial<Record<OverlayMarkerId, HTMLButtonElement | null>>>({});
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const lastOpenedRef = useRef<OverlayMarkerId | null>(null);

  const openContent = markers.find((marker) => marker.id === openMarker) ?? null;

  // Focus management: opening a card focuses its close button.
  useEffect(() => {
    if (openMarker) {
      lastOpenedRef.current = openMarker;
      closeRef.current?.focus();
    }
  }, [openMarker]);

  const closeCard = (returnFocus: boolean) => {
    const markerId = lastOpenedRef.current;
    setOpenMarker(null);
    if (returnFocus && markerId) {
      markerRefs.current[markerId]?.focus();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && openMarker) {
      event.preventDefault();
      closeCard(true);
    }
  };

  return (
    <div
      data-testid="ar-stage"
      onKeyDown={handleKeyDown}
      className="relative h-[72dvh] max-h-[760px] min-h-[520px] w-full overflow-hidden rounded-xl bg-gradient-to-b from-info-soft via-surface-secondary to-accent/50 shadow-raised ring-1 ring-border"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Live camera backdrop (video only; no per-frame JS). */}
      <video
        ref={videoRef}
        aria-label={cameraActive ? 'Live camera view' : undefined}
        aria-hidden={!cameraActive}
        autoPlay
        muted
        playsInline
        className={cn(
          'absolute inset-0 h-full w-full object-cover transition-opacity duration-300',
          cameraActive ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />

      {/* Non-AR fallback: neutral illustrated stage, same overlays. */}
      {!cameraActive ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6">
          <PreviewIllustration />
          <Badge variant="info" className="bg-surface/90 backdrop-blur">
            Camera off — preview mode
          </Badge>
          <p className="type-body-sm max-w-sm text-center text-text-secondary-strong">
            The markers below are fully interactive in preview mode. Activate the camera to see the
            same overlays over your camera view.
          </p>
        </div>
      ) : null}

      {/* Scanning frame: a visual guide only. It does not detect, track or
          lock onto anything, and the honesty label says so. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[46%] w-[68%] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-dashed border-accent/90 shadow-[0_0_0_1px_rgb(33_124_115/0.25)]"
      />

      {/* Product label: brand + generic + verification, from the record. */}
      <div className="absolute inset-x-3 top-3 flex justify-center sm:inset-x-4 sm:top-4">
        <div className="max-w-full rounded-lg bg-surface/90 px-4 py-3 text-center shadow-raised ring-1 ring-border backdrop-blur-md">
          <p className="type-h3 break-words">{medicine.brandName}</p>
          <p className="type-body-sm break-words text-text-secondary-strong">
            {medicine.genericName}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
            <VerificationBadge status={medicine.verificationStatus} />
            {medicine.verificationStatus === 'demo' ? (
              <Badge variant="warning">Demonstration data</Badge>
            ) : null}
          </div>
        </div>
      </div>

      {/* Markers */}
      {markers.map((marker) => {
        const Icon = markerIcons[marker.id];
        const isOpen = openMarker === marker.id;
        return (
          <button
            key={marker.id}
            ref={(element) => {
              markerRefs.current[marker.id] = element;
            }}
            type="button"
            aria-expanded={isOpen}
            aria-pressed={isOpen}
            aria-controls={isOpen ? 'ar-marker-card' : undefined}
            onClick={() => (isOpen ? closeCard(false) : setOpenMarker(marker.id))}
            className={cn(
              'absolute z-10 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-full px-3.5 py-2 text-body-sm font-semibold shadow-raised ring-1 backdrop-blur-md transition',
              'motion-safe:animate-ar-marker',
              markerPositions[marker.id],
              isOpen
                ? 'bg-primary-dark text-surface ring-primary-dark'
                : 'bg-surface/90 text-primary-dark ring-accent hover:bg-surface',
            )}
          >
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0" />
            <span>{marker.label}</span>
            {marker.uncertain ? (
              <span className="sr-only">(not verified in this record)</span>
            ) : null}
          </button>
        );
      })}

      {/* Open marker card: bottom sheet on mobile, anchored panel above. */}
      {openContent ? (
        <section
          id="ar-marker-card"
          role="region"
          aria-label={openContent.title}
          className="motion-safe:animate-ar-card absolute inset-x-3 bottom-3 z-20 max-h-[55%] overflow-y-auto rounded-xl bg-surface/95 p-4 shadow-overlay ring-1 ring-border backdrop-blur-md sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 sm:max-w-[calc(100%-2rem)]"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="type-h3 flex items-center gap-2">
              {(() => {
                const Icon = markerIcons[openContent.id];
                return (
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      'h-5 w-5 shrink-0',
                      openContent.uncertain ? 'text-warning-strong' : 'text-primary-dark',
                    )}
                  />
                );
              })()}
              {openContent.title}
            </h3>
            <button
              ref={closeRef}
              type="button"
              aria-label={`Close ${openContent.title}`}
              onClick={() => closeCard(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-text-secondary-strong transition hover:bg-surface-secondary hover:text-text-primary"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
          <ul className="mt-2 space-y-1.5">
            {openContent.lines.map((line) => (
              <li key={line} className="type-body-sm break-words">
                {line}
              </li>
            ))}
          </ul>
          {openContent.id === 'details' ? (
            <Link
              to={`/medicines/${encodeURIComponent(medicine.id)}`}
              className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full bg-primary-dark px-5 text-body-sm font-semibold text-surface shadow-card transition hover:bg-primary-darker"
            >
              Return to medicine details
            </Link>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
