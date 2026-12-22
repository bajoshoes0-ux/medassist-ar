/**
 * /scanner — barcode scanner (PROMPT 06) + OCR text mode (PROMPT 07),
 * both feeding the PROMPT 08 identification engine.
 *
 * Mode tabs (Barcode | OCR text) are deep-linkable: /scanner defaults to
 * barcode, /scanner?mode=ocr opens OCR. The OCR panel (and Tesseract
 * itself, on first run) is lazy-loaded only when OCR mode is opened.
 * Camera decoding is local (ZXing); permission is explained before it is
 * requested, manual entry is always available, and every result goes
 * through a safety confirmation: a barcode match or OCR text alone never
 * proves medicine identity, and demo records stay labelled as demo.
 */
import { lazy, Suspense, useId } from 'react';
import { useSearchParams } from 'react-router';
import { Camera, CameraOff, Lock, ScanLine, Square, Video } from 'lucide-react';

import { Disclaimer } from '../../components/shared/Disclaimer';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { LoadingSpinner } from '../../components/ui/LoadingSpinner';
import { Tabs } from '../../components/ui/Tabs';
import { medicineService, type MedicineService } from '../../services/medicineService';
import { ManualBarcodeEntry } from './ManualBarcodeEntry';
import type { OcrPanelProps } from './ocr/OcrPanel';
import { ScannerResultPanel } from './ScannerResultPanel';
import { useBarcodeScanner, type BarcodeReaderLike, type ScannerStatus } from './useBarcodeScanner';

const OcrPanel = lazy(() =>
  import('./ocr/OcrPanel').then((module) => ({ default: module.OcrPanel })),
);

export type ScannerMode = 'barcode' | 'ocr';

export interface ScannerPageProps {
  service?: MedicineService;
  /** Injectable decoder factory (tests mock ZXing; no physical camera). */
  createReader?: () => BarcodeReaderLike;
  /** Injectable camera-support check (secure context + mediaDevices). */
  checkCameraSupport?: () => boolean;
  /** Injectable OCR recognizer/preparation (tests mock Tesseract). */
  ocrRecognize?: OcrPanelProps['recognize'];
  ocrPrepare?: OcrPanelProps['prepare'];
  onOcrSubmission?: OcrPanelProps['onSubmission'];
}

const STATUS_TEXT: Record<ScannerStatus, string> = {
  idle: 'Camera is off. Read the permission note, then start scanning when you are ready.',
  requesting: 'Requesting camera permission…',
  scanning: 'Scanning… hold the barcode inside the frame, steady and well lit.',
  stopped: 'Camera stopped.',
  denied: 'Camera permission denied. Manual entry below still works.',
  'no-camera': 'No usable camera found. Manual entry below still works.',
  insecure:
    'Camera access needs a secure context (HTTPS or localhost). Manual entry below still works.',
  error: 'The camera could not be started. Manual entry below still works.',
  result: 'Code captured. Check the result and confirm it against your packaging.',
};

const cornerClasses = 'absolute h-8 w-8 border-accent';
const cornerStyles = [
  'top-0 left-0 rounded-tl-lg border-t-4 border-l-4',
  'top-0 right-0 rounded-tr-lg border-t-4 border-r-4',
  'bottom-0 left-0 rounded-bl-lg border-b-4 border-l-4',
  'right-0 bottom-0 rounded-br-lg border-r-4 border-b-4',
];

export function ScannerPage({
  service = medicineService,
  createReader,
  checkCameraSupport,
  ocrRecognize,
  ocrPrepare,
  onOcrSubmission,
}: ScannerPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode: ScannerMode = searchParams.get('mode') === 'ocr' ? 'ocr' : 'barcode';
  const selectMode = (id: string) => {
    setSearchParams(id === 'ocr' ? { mode: 'ocr' } : {}, { replace: true });
  };
  const {
    videoRef,
    status,
    errorMessage,
    result,
    devices,
    selectedDeviceId,
    start,
    stop,
    reset,
    scanAgain,
    selectDevice,
    submitManualCode,
  } = useBarcodeScanner({ createReader, checkCameraSupport });
  const cameraSelectId = useId();
  const isActive = status === 'scanning' || status === 'requesting';
  const canRetry = status === 'denied' || status === 'no-camera' || status === 'error';

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="type-h1">Scanner</h1>
        <p className="type-body max-w-2xl text-text-secondary-strong">
          Scan the barcode on medicine packaging with your smartphone camera, type the barcode value
          manually, or photograph the packaging text and read it with OCR. Supported barcode
          formats: EAN-13, EAN-8, UPC-A, UPC-E, Code 128 and QR Code.
        </p>
      </header>

      <Tabs
        ariaLabel="Scanner mode"
        activeId={mode}
        onActiveIdChange={selectMode}
        items={[
          {
            id: 'barcode',
            label: 'Barcode',
            content:
              mode === 'barcode' ? (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
                  <Card aria-labelledby="camera-heading" className="space-y-4">
                    <h2 id="camera-heading" className="type-h3 flex items-center gap-2">
                      <Video aria-hidden="true" className="h-5 w-5 text-primary-dark" />
                      Camera scanner
                    </h2>

                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-text-primary">
                      <video
                        ref={videoRef}
                        playsInline
                        muted
                        aria-label="Camera preview for barcode scanning"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                      {!isActive ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-surface">
                          <CameraOff aria-hidden="true" className="h-10 w-10 opacity-80" />
                          <p className="type-body-sm max-w-xs">
                            {status === 'result'
                              ? 'Code captured — the camera is off again.'
                              : 'The camera preview will appear here.'}
                          </p>
                        </div>
                      ) : null}
                      {/* Decorative viewfinder: frame corners + animated scan line. */}
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
                        <div className="absolute inset-x-[12%] inset-y-[18%]">
                          {cornerStyles.map((style) => (
                            <span key={style} className={`${cornerClasses} ${style}`} />
                          ))}
                          {status === 'scanning' ? (
                            <span className="absolute right-[4%] left-[4%] h-0.5 animate-scan-line rounded-full bg-accent shadow-raised motion-reduce:animate-none" />
                          ) : null}
                        </div>
                      </div>
                    </div>

                    <p
                      aria-live="polite"
                      role="status"
                      className="type-body-sm text-text-secondary-strong"
                    >
                      {STATUS_TEXT[status]}
                    </p>

                    {status === 'insecure' ? (
                      <Alert variant="warning" title="Secure connection required">
                        <p>
                          Browsers only allow camera access on HTTPS pages or on localhost, so
                          scanning is unavailable here. Open MedAssist AR over HTTPS (or run it on
                          localhost) to scan — or enter the barcode manually, which works
                          everywhere.
                        </p>
                      </Alert>
                    ) : null}

                    {canRetry && errorMessage ? (
                      <Alert
                        variant={status === 'denied' ? 'warning' : 'error'}
                        title="Camera unavailable"
                      >
                        <p>{errorMessage}</p>
                      </Alert>
                    ) : null}

                    {!isActive && status !== 'insecure' ? (
                      <div className="rounded-lg border border-border bg-surface-secondary p-4">
                        <h3 className="type-label flex items-center gap-2">
                          <Lock aria-hidden="true" className="h-4 w-4 text-primary-dark" />
                          Before you allow the camera
                        </h3>
                        <ul className="type-body-sm mt-2 list-disc space-y-1 pl-5">
                          <li>
                            The camera is used only to read the barcode on medicine packaging while
                            this page is open.
                          </li>
                          <li>
                            Decoding happens locally in your browser (ZXing). In this implementation
                            no camera frames are uploaded or stored.
                          </li>
                          <li>
                            You can stop scanning at any time, and manual entry below never needs
                            the camera.
                          </li>
                        </ul>
                      </div>
                    ) : null}

                    {devices.length > 1 ? (
                      <div className="space-y-1.5">
                        <label htmlFor={cameraSelectId} className="type-label block">
                          Camera
                        </label>
                        <select
                          id={cameraSelectId}
                          value={selectedDeviceId}
                          onChange={(event) => selectDevice(event.target.value)}
                          className="min-h-12 w-full rounded-md border border-border bg-surface px-4 text-body text-text-primary shadow-card transition hover:border-accent focus:border-primary-dark focus:outline-none focus-visible:outline-3 focus-visible:outline-primary-dark"
                        >
                          <option value="">Default camera (rear preferred)</option>
                          {devices.map((device, index) => (
                            <option key={device.deviceId || index} value={device.deviceId}>
                              {device.label || `Camera ${index + 1}`}
                            </option>
                          ))}
                        </select>
                        <p className="type-caption">
                          Switching camera restarts the preview with the selected device.
                        </p>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      {isActive ? (
                        <Button
                          variant="danger"
                          icon={<Square aria-hidden="true" className="h-4 w-4" />}
                          onClick={stop}
                        >
                          Stop scanning
                        </Button>
                      ) : (
                        <Button
                          icon={<Camera aria-hidden="true" className="h-4 w-4" />}
                          onClick={start}
                          disabled={status === 'insecure'}
                        >
                          {canRetry ? 'Try camera again' : 'Start scanning'}
                        </Button>
                      )}
                      {status === 'result' ? (
                        <Button
                          variant="secondary"
                          icon={<ScanLine aria-hidden="true" className="h-4 w-4" />}
                          onClick={scanAgain}
                        >
                          Scan again
                        </Button>
                      ) : null}
                    </div>
                  </Card>

                  <div className="space-y-5">
                    {result ? (
                      <ScannerResultPanel
                        key={`${result.source}-${result.value}`}
                        code={result}
                        service={service}
                        onScanAgain={scanAgain}
                        onReset={reset}
                      />
                    ) : null}
                    <ManualBarcodeEntry onSubmitCode={submitManualCode} />
                  </div>
                </div>
              ) : null,
          },
          {
            id: 'ocr',
            label: 'OCR text',
            content:
              mode === 'ocr' ? (
                <Suspense
                  fallback={
                    <p role="status" className="type-body-sm flex items-center gap-2">
                      <LoadingSpinner size="sm" label="Loading OCR" />
                      Loading OCR…
                    </p>
                  }
                >
                  <OcrPanel
                    service={service}
                    recognize={ocrRecognize}
                    prepare={ocrPrepare}
                    onSubmission={onOcrSubmission}
                  />
                </Suspense>
              ) : null,
          },
        ]}
      />

      <Disclaimer />
    </div>
  );
}
