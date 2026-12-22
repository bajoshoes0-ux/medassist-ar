/**
 * /ar — interactive medicine AR experience (PROMPT 10).
 *
 * Camera-based 2D overlays over the live camera view, with an identical
 * non-AR preview fallback. This is not VR and not spatial AR: there is no
 * detection, tracking or lock-on. The overlays show the SELECTED catalog
 * record only; the camera is not identifying packaging in this view
 * (identification happens in the Scanner). Selection comes from the
 * catalog via MedicineService, preselected by ?medicine=<id> (the
 * "View in AR" link on the detail page).
 *
 * Safety: overlay content is record-only (buildOverlayMarkers), warnings
 * and storage follow the PROMPT 09 verified-only rules, uncertainty is
 * always visible, and nothing here gives dosage/diagnosis/start-stop or
 * "safe for you" claims. Demo records are fictitious.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Box, Camera, CameraOff, Pill, ScanLine, X } from 'lucide-react';

import { Disclaimer } from '../../components/shared/Disclaimer';
import { useLanguage } from '../../i18n/LanguageContext';
import { VoiceControls } from '../voice/VoiceControls';
import { buildMedicineSpeech, buildWarningsSpeech } from '../voice/spokenText';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  filterMedicines,
  medicineService,
  type MedicineService,
} from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { cn } from '../../utils/cn';
import { ExpandableSection } from '../medicines/ExpandableSection';
import { SourceLabel } from '../medicines/SourceLabel';
import { VerificationBadge } from '../medicines/VerificationBadge';
import { verificationStatusMeaning } from '../medicines/verificationStatus';
import {
  detectArCapabilities,
  medicineModelUrl,
  probeWebXrImmersiveAr,
  type ArCapabilities,
} from './arCapability';
import { Overlay2D } from './Overlay2D';
import { rendererAvailabilities } from './overlayRenderer';
import { useArCamera, type UseArCameraOptions } from './useArCamera';

const actionLinkClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap shadow-card transition';
const primaryActionClass = `${actionLinkClass} bg-primary-dark text-surface hover:bg-primary-darker`;
const secondaryActionClass = `${actionLinkClass} border border-border bg-surface text-text-primary hover:border-accent hover:bg-surface-secondary`;

type CatalogState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; medicines: Medicine[] };

export interface ArPageProps {
  service?: MedicineService;
  /** Injectable camera options for tests (mocked mediaDevices). */
  cameraOptions?: UseArCameraOptions;
  /** Injectable capability snapshot for tests (mocked navigator). */
  capabilities?: ArCapabilities;
}

function CapabilityPanel({
  capabilities,
  medicine,
}: {
  capabilities: ArCapabilities;
  medicine: Medicine;
}) {
  const renderers = rendererAvailabilities(capabilities, medicine);
  const modelUrl = medicineModelUrl(medicine);
  const webXrText = !capabilities.webXr.present
    ? 'WebXR API not present in this browser.'
    : capabilities.webXr.immersiveArSupported === null
      ? 'WebXR API present; immersive-ar support unknown.'
      : capabilities.webXr.immersiveArSupported
        ? 'Browser reports WebXR immersive-ar support (no WebXR scene is implemented yet).'
        : 'Browser does not report WebXR immersive-ar support.';

  return (
    <ExpandableSection
      title="Device & AR capabilities"
      description="What this device supports, and which AR renderers could be added later."
    >
      <ul className="space-y-2">
        <li className="type-body-sm">
          <span className="font-semibold">Camera:</span>{' '}
          {capabilities.camera.supported
            ? 'getUserMedia available in a secure context. Permission is only requested when you tap “Activate camera”.'
            : capabilities.camera.reason === 'insecure-context'
              ? 'blocked — camera access needs HTTPS or localhost.'
              : 'no mediaDevices/getUserMedia in this browser.'}
        </li>
        <li className="type-body-sm">
          <span className="font-semibold">WebXR:</span> {webXrText}
        </li>
        <li className="type-body-sm">
          <span className="font-semibold">Platform hints:</span>{' '}
          {capabilities.platform.sceneViewerHint
            ? 'Android device — Scene Viewer could hand off a GLB model in a future version.'
            : capabilities.platform.quickLookHint
              ? 'iOS device — AR Quick Look could hand off a USDZ model in a future version.'
              : 'no Android Scene Viewer / iOS Quick Look hint on this device.'}{' '}
          {capabilities.platform.modelViewerRegistered
            ? 'A <model-viewer> element is registered in this page.'
            : 'No <model-viewer> element is loaded.'}
        </li>
        <li className="type-body-sm">
          <span className="font-semibold">3D model:</span>{' '}
          {modelUrl
            ? 'this record carries a model URL, but no 3D renderer is wired up yet.'
            : '3D model not available for this record.'}
        </li>
      </ul>
      <ul className="mt-3 space-y-2">
        {renderers.map((renderer) => (
          <li key={renderer.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="type-body-sm font-semibold">{renderer.label}</span>
            <Badge variant={renderer.available ? 'success' : 'neutral'}>
              {renderer.available ? 'Available' : 'Not available'}
            </Badge>
            <span className="type-body-sm w-full text-text-secondary-strong">
              {renderer.reason}
            </span>
          </li>
        ))}
      </ul>
      <p className="type-body-sm mt-3 text-text-secondary-strong">
        Future 3D renderers (Three.js, &lt;model-viewer&gt;, Scene Viewer, Quick Look, WebXR) are
        documented extension points only — none is installed, and each would only be offered when
        the device supports it and the record carries a model URL.
      </p>
    </ExpandableSection>
  );
}

export function ArPage({ service = medicineService, cameraOptions, capabilities }: ArPageProps) {
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedId = searchParams.get('medicine');

  const [catalog, setCatalog] = useState<CatalogState>({ status: 'loading' });
  const [reloadCount, setReloadCount] = useState(0);
  const [query, setQuery] = useState('');
  const [stageClosed, setStageClosed] = useState(false);
  const selectorHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const camera = useArCamera(cameraOptions ?? {});

  // Capability snapshot + async WebXR probe (detection only).
  const [detectedCapabilities, setDetectedCapabilities] = useState<ArCapabilities>(
    () => capabilities ?? detectArCapabilities(),
  );
  useEffect(() => {
    if (capabilities) return;
    let cancelled = false;
    probeWebXrImmersiveAr().then((immersiveArSupported) => {
      if (cancelled || immersiveArSupported === null) return;
      setDetectedCapabilities((current) => ({
        ...current,
        webXr: { ...current.webXr, immersiveArSupported },
      }));
    });
    return () => {
      cancelled = true;
    };
  }, [capabilities]);
  const effectiveCapabilities = capabilities ?? detectedCapabilities;

  useEffect(() => {
    let cancelled = false;
    service
      .listMedicines()
      .then((medicines) => {
        if (!cancelled) setCatalog({ status: 'ready', medicines });
      })
      .catch(() => {
        if (!cancelled) setCatalog({ status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [service, reloadCount]);

  const medicines = useMemo(() => (catalog.status === 'ready' ? catalog.medicines : []), [catalog]);
  const selected = requestedId
    ? (medicines.find((medicine) => medicine.id === requestedId) ?? null)
    : null;
  const unknownRequested = catalog.status === 'ready' && requestedId !== null && selected === null;
  const visibleMedicines = useMemo(() => filterMedicines(medicines, { query }), [medicines, query]);

  const selectMedicine = (medicine: Medicine) => {
    setStageClosed(false);
    setSearchParams({ medicine: medicine.id });
  };

  const closeAr = () => {
    camera.stop();
    setStageClosed(true);
    // Return to the selection: move focus back to the selector heading.
    selectorHeadingRef.current?.focus();
  };

  const cameraActive = camera.status === 'active';
  const cameraFailed =
    camera.status === 'denied' ||
    camera.status === 'no-camera' ||
    camera.status === 'insecure' ||
    camera.status === 'busy' ||
    camera.status === 'error';

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <p className="type-overline">Augmented visual experience</p>
        <h1 className="type-h1">{t('ar.title')}</h1>
        <p className="type-body max-w-prose text-text-secondary-strong">
          Interactive information markers over your camera view — or over a preview stage when the
          camera is off. Choose a medicine record below, then tap a marker to read what that record
          says.
        </p>
        <Alert variant="info" title="What this view does — and does not — do">
          <p>
            The overlays show the selected record only. The camera is not identifying packaging in
            this view, and nothing is detected or tracked in the image — use the Scanner to identify
            packaging. Always compare with the physical packaging and its leaflet.
          </p>
        </Alert>
      </header>

      {/* Selection */}
      <section aria-labelledby="ar-selector-heading" className="space-y-3">
        <h2
          id="ar-selector-heading"
          ref={selectorHeadingRef}
          tabIndex={-1}
          className="type-h2 outline-none"
        >
          {t('ar.chooseRecord')}
        </h2>

        {catalog.status === 'loading' ? (
          <div aria-busy="true" className="space-y-3">
            <p role="status" className="type-body-sm text-text-secondary-strong">
              Loading catalog…
            </p>
            <Card aria-hidden="true">
              <div className="space-y-3">
                <Skeleton variant="text" className="w-1/2" />
                <Skeleton variant="text" className="w-2/3" />
              </div>
            </Card>
          </div>
        ) : null}

        {catalog.status === 'error' ? (
          <Alert variant="error" title="Could not load the catalog">
            <p>
              Something went wrong while loading the records. Nothing is shown rather than guessing.
            </p>
            <Button
              variant="secondary"
              className="mt-3"
              onClick={() => {
                setCatalog({ status: 'loading' });
                setReloadCount((count) => count + 1);
              }}
            >
              Retry
            </Button>
          </Alert>
        ) : null}

        {unknownRequested ? (
          <Alert variant="warning" title="Unknown medicine record">
            <p>
              No record exists for <code className="font-semibold break-all">{requestedId}</code> in
              the catalog, so no overlays are shown for it and nothing is invented. Choose a record
              below, browse the catalog, or scan the packaging.
            </p>
          </Alert>
        ) : null}

        {catalog.status === 'ready' ? (
          <>
            <SearchInput
              label="Search records by brand, generic name or ingredient"
              value={query}
              onValueChange={setQuery}
              placeholder="e.g. ParaNova or paracetamol"
            />
            {visibleMedicines.length === 0 ? (
              <p role="status" className="type-body-sm text-text-secondary-strong">
                No records match “{query}”. Try another search, or browse the full catalog.
              </p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2" aria-label="Medicine records">
                {visibleMedicines.map((medicine) => {
                  const isSelected = selected?.id === medicine.id;
                  return (
                    <li key={medicine.id}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => selectMedicine(medicine)}
                        className={cn(
                          'flex min-h-11 w-full flex-col items-start gap-1 rounded-lg border px-4 py-3 text-start shadow-card transition',
                          isSelected
                            ? 'border-primary-dark bg-info-soft ring-1 ring-primary-dark'
                            : 'border-border bg-surface hover:border-accent hover:bg-surface-secondary',
                        )}
                      >
                        <span className="type-body-sm font-semibold break-words">
                          {medicine.brandName}
                          <span className="font-normal text-text-secondary-strong">
                            {' '}
                            · {medicine.genericName}
                          </span>
                        </span>
                        <span className="flex flex-wrap items-center gap-2">
                          <VerificationBadge status={medicine.verificationStatus} />
                          {isSelected ? <Badge variant="primary">Selected</Badge> : null}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : null}
      </section>

      {/* No selection */}
      {catalog.status === 'ready' && !selected ? (
        <EmptyState
          icon={Box}
          title="No medicine selected"
          description="Select a record above to see its information markers. The overlays only ever show the record you selected — they never guess what is in front of the camera."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/medicines" className={primaryActionClass}>
                <Pill aria-hidden="true" className="h-4 w-4" />
                Browse medicines
              </Link>
              <Link to="/scanner" className={secondaryActionClass}>
                <ScanLine aria-hidden="true" className="h-4 w-4" />
                Scan a medicine
              </Link>
            </div>
          }
        />
      ) : null}

      {/* Selected record: camera controls + stage + details */}
      {selected ? (
        <>
          <section aria-labelledby="ar-stage-heading" className="space-y-3">
            <div className="space-y-1">
              <h2 id="ar-stage-heading" className="type-h2">
                {selected.brandName} overlays
              </h2>
              <p className="type-body-sm max-w-prose text-text-secondary-strong">
                {verificationStatusMeaning(selected.verificationStatus)}
              </p>
            </div>

            {!stageClosed ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  {!cameraActive ? (
                    <Button
                      onClick={() => void camera.start()}
                      loading={camera.status === 'requesting'}
                      icon={<Camera aria-hidden="true" className="h-4 w-4" />}
                    >
                      {camera.status === 'requesting' ? 'Requesting camera…' : 'Activate camera'}
                    </Button>
                  ) : (
                    <Badge
                      variant="success"
                      icon={<Camera aria-hidden="true" className="h-3.5 w-3.5" />}
                    >
                      Camera on — rear camera preferred
                    </Badge>
                  )}
                  <Button
                    variant="secondary"
                    onClick={closeAr}
                    icon={<X aria-hidden="true" className="h-4 w-4" />}
                  >
                    Close AR
                  </Button>
                  <Link
                    to={`/medicines/${encodeURIComponent(selected.id)}`}
                    className={secondaryActionClass}
                  >
                    Return to medicine details
                  </Link>
                </div>
                <p className="type-body-sm max-w-prose text-text-secondary-strong">
                  “Activate camera” asks your browser for camera permission and shows the live view
                  behind the markers. The video stays on your device in this view — it is not
                  uploaded, recorded, or used to identify anything. Camera access needs HTTPS or
                  localhost.
                </p>

                {cameraFailed && camera.errorMessage ? (
                  <Alert
                    variant="warning"
                    title={
                      camera.status === 'denied'
                        ? 'Camera permission denied'
                        : camera.status === 'no-camera'
                          ? 'No camera found'
                          : camera.status === 'insecure'
                            ? 'Secure connection needed'
                            : camera.status === 'busy'
                              ? 'Camera busy'
                              : 'Camera unavailable'
                    }
                  >
                    <p>{camera.errorMessage}</p>
                  </Alert>
                ) : null}

                <Overlay2D
                  key={selected.id}
                  medicine={selected}
                  cameraActive={cameraActive}
                  videoRef={camera.videoRef}
                />
                <p className="type-caption">
                  Markers are fixed to the edges of the stage — they do not track or point at parts
                  of the packaging. Tap Ingredients, Warnings, Storage or Details / Source to read
                  the selected record.
                </p>
              </>
            ) : (
              <Card className="space-y-3">
                <p className="type-body-sm flex items-center gap-2">
                  <CameraOff aria-hidden="true" className="h-5 w-5 shrink-0 text-primary-dark" />
                  AR is closed and the camera is off. Choose another record above, reopen the
                  preview, or return to the medicine details.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={() => setStageClosed(false)}>
                    Reopen AR preview
                  </Button>
                  <Link
                    to={`/medicines/${encodeURIComponent(selected.id)}`}
                    className={primaryActionClass}
                  >
                    Return to medicine details
                  </Link>
                </div>
              </Card>
            )}
          </section>

          <VoiceControls
            actions={[
              {
                id: 'ar-read-info',
                label: t('voice.readInfo'),
                buildText: () => buildMedicineSpeech(selected, language),
              },
              {
                id: 'ar-read-warnings',
                label: t('voice.readWarnings'),
                buildText: () => buildWarningsSpeech(selected, language),
              },
            ]}
          />

          <ExpandableSection
            title="Medicine details & source"
            description="Key facts and source attribution for the selected record."
          >
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Brand</dt>
                <dd className="type-body mt-1 break-words">{selected.brandName}</dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Generic name</dt>
                <dd className="type-body mt-1 break-words">{selected.genericName}</dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Manufacturer</dt>
                <dd className="type-body mt-1 break-words">{selected.manufacturer}</dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Form</dt>
                <dd className="type-body mt-1 break-words">{selected.form}</dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Packaging strength</dt>
                <dd className="type-body mt-1 break-words">
                  {selected.strength ?? 'Not available in this record'}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Barcode</dt>
                <dd className="type-body mt-1 break-words">
                  {selected.barcode ?? 'Not available in this record'}
                </dd>
              </div>
            </dl>
            <div className="mt-4 border-t border-border pt-4">
              <SourceLabel medicine={selected} />
            </div>
            <Link
              to={`/medicines/${encodeURIComponent(selected.id)}`}
              className={`${primaryActionClass} mt-4`}
            >
              Return to medicine details
            </Link>
          </ExpandableSection>

          <CapabilityPanel capabilities={effectiveCapabilities} medicine={selected} />
        </>
      ) : null}

      <Disclaimer />
    </div>
  );
}
