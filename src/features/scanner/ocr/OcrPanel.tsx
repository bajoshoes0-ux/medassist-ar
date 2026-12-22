/**
 * OCR packaging text recognition (PROMPT 07) — the Scanner page's
 * "OCR text" mode. Lazy-loaded only when that mode is opened.
 *
 * Safety: OCR is extraction, not medical verification. Raw text is kept
 * verbatim, candidate fields are transparent heuristics the user must
 * check against the packaging, strength is text found (never a dosage
 * instruction), and provisional catalog matches stay unverified behind
 * the same packaging-comparison confirmation as the barcode flow. The
 * demo catalog is not an authoritative record.
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  Camera,
  Copy,
  Pill,
  RefreshCw,
  ScanText,
  Square,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react';

import { Alert } from '../../../components/ui/Alert';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { medicineService, type MedicineService } from '../../../services/medicineService';
import type { Medicine } from '../../../types/medicine';
import { VerificationBadge } from '../../medicines/VerificationBadge';
import { extractOcrCandidates } from './ocrCandidates';
import {
  ACCEPTED_OCR_IMAGE_TYPES,
  formatFileSize,
  OcrImageDecodeError,
  prepareOcrImage,
  validateOcrImageFile,
  type PreparedOcrImage,
} from './ocrImage';
import {
  cancelOcr,
  disposeOcrWorker,
  OcrCancelledError,
  recognizePackagingText,
} from './ocrService';
import {
  DEFAULT_OCR_LANGUAGES,
  EMPTY_OCR_CANDIDATES,
  OCR_LANGUAGE_OPTIONS,
  type OcrCandidates,
  type OcrLanguageCode,
  type OcrProgress,
  type OcrRecognition,
  type OcrSubmission,
} from './ocrTypes';

export interface OcrPanelProps {
  service?: MedicineService;
  /** Injectable recognizer (tests mock Tesseract; no network). */
  recognize?: (
    image: Blob | HTMLCanvasElement,
    languages: OcrLanguageCode[],
    onProgress: (progress: OcrProgress) => void,
  ) => Promise<OcrRecognition>;
  /** Injectable image preparation (tests skip canvas decoding). */
  prepare?: (file: File, options: { preprocess: boolean }) => Promise<PreparedOcrImage>;
  /** Receives the typed submission payload (PROMPT 08 matching input). */
  onSubmission?: (submission: OcrSubmission) => void;
}

type Phase = 'idle' | 'running' | 'done' | 'empty' | 'error' | 'cancelled';
type MatchState = 'idle' | 'searching' | 'done' | 'error';

const inputClasses =
  'min-h-12 w-full rounded-md border border-border bg-surface px-4 py-2.5 text-body text-text-primary shadow-card transition placeholder:text-text-secondary-strong hover:border-accent focus:border-primary-dark focus:outline-none focus-visible:outline-3 focus-visible:outline-primary-dark';
const linkButtonClasses =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap transition';

function friendlyStatus(status: string): string {
  if (status.includes('recognizing')) return 'Recognizing text';
  if (status.includes('loading language')) return 'Loading language data';
  if (status.includes('initializing')) return 'Initializing OCR engine';
  if (status.includes('loading tesseract core')) return 'Loading OCR engine';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

export function OcrPanel({
  service = medicineService,
  recognize = recognizePackagingText,
  prepare = prepareOcrImage,
  onSubmission,
}: OcrPanelProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [languages, setLanguages] = useState<OcrLanguageCode[]>(DEFAULT_OCR_LANGUAGES);
  const [preprocess, setPreprocess] = useState(true);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState<OcrProgress>({ status: '', progress: 0 });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [qualityHints, setQualityHints] = useState<string[]>([]);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [originalText, setOriginalText] = useState('');
  const [correctedText, setCorrectedText] = useState('');
  const [candidates, setCandidates] = useState<OcrCandidates>(EMPTY_OCR_CANDIDATES);
  const [ingredientsText, setIngredientsText] = useState('');
  const [copied, setCopied] = useState(false);
  const [matchState, setMatchState] = useState<MatchState>('idle');
  const [matches, setMatches] = useState<Medicine[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const captureInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const runIdRef = useRef(0);
  const baseId = useId();

  // Leaving OCR mode / unmounting terminates the worker and revokes the
  // preview object URL — no leaks.
  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      void disposeOcrWorker();
    };
  }, []);

  const resetResult = () => {
    setPhase('idle');
    setErrorMessage(null);
    setQualityHints([]);
    setConfidence(null);
    setOriginalText('');
    setCorrectedText('');
    setCandidates(EMPTY_OCR_CANDIDATES);
    setIngredientsText('');
    setMatchState('idle');
    setMatches([]);
    setSelectedMatchId(null);
    setConfirmed(false);
  };

  const acceptFile = (next: File | null) => {
    if (!next) return;
    const validation = validateOcrImageFile(next);
    if (!validation.ok) {
      setFileError(validation.message ?? 'That image cannot be used for OCR.');
      return;
    }
    setFileError(null);
    runIdRef.current += 1;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    const url = URL.createObjectURL(next);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setFile(next);
    resetResult();
  };

  const removeFile = () => {
    runIdRef.current += 1;
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
    setPreviewUrl(null);
    setFile(null);
    setFileError(null);
    resetResult();
  };

  const toggleLanguage = (code: OcrLanguageCode, checked: boolean) => {
    setLanguages((current) =>
      checked ? [...current, code] : current.filter((language) => language !== code),
    );
  };

  const applyCandidates = (next: OcrCandidates) => {
    setCandidates(next);
    setIngredientsText(next.activeIngredients.join(', '));
  };

  const runOcr = async () => {
    if (!file || phase === 'running' || languages.length === 0) return;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    setPhase('running');
    setErrorMessage(null);
    setProgress({ status: 'Preparing image', progress: 0 });
    setMatchState('idle');
    setMatches([]);
    setSelectedMatchId(null);
    setConfirmed(false);
    try {
      const prepared = await prepare(file, { preprocess });
      if (runIdRef.current !== runId) return;
      setQualityHints(prepared.quality?.hints ?? []);
      const result = await recognize(prepared.image, languages, (next) => {
        if (runIdRef.current === runId) setProgress(next);
      });
      if (runIdRef.current !== runId) return;
      setOriginalText(result.text);
      setCorrectedText(result.text);
      setConfidence(result.confidence);
      applyCandidates(extractOcrCandidates(result.text));
      setPhase(result.text.trim() ? 'done' : 'empty');
    } catch (error) {
      if (runIdRef.current !== runId) return;
      if (error instanceof OcrCancelledError) {
        setPhase('cancelled');
        return;
      }
      setPhase('error');
      setErrorMessage(
        error instanceof OcrImageDecodeError
          ? `${error.message} Try a different photo or a PNG/JPEG export of the image.`
          : 'OCR failed — the engine or language data may not have loaded. Check your connection (the first OCR run downloads the engine and language data) and retry.',
      );
      // Manual typing stays possible after a failure.
      if (!correctedText) applyCandidates(EMPTY_OCR_CANDIDATES);
    }
  };

  const cancelRun = async () => {
    runIdRef.current += 1;
    setPhase('cancelled');
    await cancelOcr();
  };

  const currentCandidates = (): OcrCandidates => ({
    ...candidates,
    activeIngredients: ingredientsText
      .split(/[,;]/)
      .map((part) => part.trim())
      .filter(Boolean),
  });

  const submitForMatching = async () => {
    const submission: OcrSubmission = {
      originalText,
      correctedText,
      candidates: currentCandidates(),
      languages,
    };
    onSubmission?.(submission);
    const query =
      submission.candidates.productName.trim() ||
      correctedText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean) ||
      '';
    if (!query) return;
    setMatchState('searching');
    setSelectedMatchId(null);
    setConfirmed(false);
    try {
      const results = await service.searchMedicines({ query });
      setMatches(results);
      setMatchState('done');
    } catch {
      setMatches([]);
      setMatchState('error');
    }
  };

  const copyCorrected = async () => {
    try {
      await navigator.clipboard.writeText(correctedText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const showEditor = phase === 'done' || phase === 'empty' || phase === 'error';
  const wordCount = correctedText.trim() ? correctedText.trim().split(/\s+/).length : 0;
  const selectedMatch = matches.find((match) => match.id === selectedMatchId) ?? null;
  const canSubmit = Boolean(candidates.productName.trim() || correctedText.trim());

  const candidateField = (
    key: 'productName' | 'manufacturer' | 'strength' | 'otherText',
    label: string,
    helper?: string,
  ) => (
    <div className="space-y-1.5">
      <label htmlFor={`${baseId}-${key}`} className="type-label flex flex-wrap items-center gap-2">
        {label}
        <Badge variant="warning">Unverified</Badge>
      </label>
      {key === 'otherText' ? (
        <textarea
          id={`${baseId}-${key}`}
          value={candidates.otherText}
          onChange={(event) => setCandidates((c) => ({ ...c, otherText: event.target.value }))}
          placeholder="Not detected"
          rows={3}
          className={inputClasses}
        />
      ) : (
        <input
          id={`${baseId}-${key}`}
          value={candidates[key]}
          onChange={(event) => setCandidates((c) => ({ ...c, [key]: event.target.value }))}
          placeholder="Not detected — type what is printed on the packaging"
          className={inputClasses}
        />
      )}
      {helper ? <p className="type-caption">{helper}</p> : null}
    </div>
  );

  return (
    <div className="space-y-5">
      <Alert variant="warning" title="OCR reads text — it does not verify a medicine">
        <p>
          Extracted text can contain errors and is unverified until you check it against the
          physical packaging. Nothing here diagnoses, prescribes, or tells you a dose. The catalog
          used for provisional matches is fictitious demonstration data, not an authoritative
          record.
        </p>
      </Alert>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.15fr_1fr]">
        <Card aria-labelledby="ocr-capture-heading" className="space-y-4">
          <h2 id="ocr-capture-heading" className="type-h3 flex items-center gap-2">
            <ScanText aria-hidden="true" className="h-5 w-5 text-primary-dark" />
            Packaging photo
          </h2>
          <p className="type-body-sm text-text-secondary-strong">
            Photograph or upload the front of the packaging. The image is processed locally in your
            browser (Tesseract in a Web Worker) and is not uploaded. On the first OCR run the OCR
            engine and language data download from a CDN, so a network connection is needed once;
            they are cached afterwards.
          </p>

          <input
            ref={captureInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            aria-label="Capture packaging photo"
            className="sr-only"
            onChange={(event) => {
              acceptFile(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />
          <input
            ref={uploadInputRef}
            type="file"
            accept={ACCEPTED_OCR_IMAGE_TYPES.join(',')}
            aria-label="Upload packaging image"
            className="sr-only"
            onChange={(event) => {
              acceptFile(event.target.files?.[0] ?? null);
              event.target.value = '';
            }}
          />

          <div
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              acceptFile(event.dataTransfer.files?.[0] ?? null);
            }}
            className="rounded-lg border border-dashed border-border bg-surface-secondary/60 p-4"
          >
            {previewUrl && file ? (
              <div className="space-y-3">
                <img
                  src={previewUrl}
                  alt="Selected medicine packaging"
                  className="max-h-80 w-full rounded-lg object-contain"
                />
                <p className="type-body-sm break-all">
                  <span className="font-semibold">{file.name}</span>{' '}
                  <span className="text-text-secondary-strong">({formatFileSize(file.size)})</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Upload aria-hidden="true" className="h-4 w-4" />}
                    onClick={() => uploadInputRef.current?.click()}
                  >
                    Replace image
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<X aria-hidden="true" className="h-4 w-4" />}
                    onClick={removeFile}
                  >
                    Remove image
                  </Button>
                </div>
              </div>
            ) : (
              <p className="type-body-sm text-text-secondary-strong">
                No image selected. Take a photo, upload one, or drag and drop an image here. Fill
                the frame with the packaging, keep it straight, well lit and in focus.
              </p>
            )}
          </div>

          {fileError ? (
            <Alert variant="error" title="Image not accepted">
              <p>{fileError}</p>
            </Alert>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              icon={<Camera aria-hidden="true" className="h-4 w-4" />}
              onClick={() => captureInputRef.current?.click()}
            >
              Take a photo
            </Button>
            <Button
              variant="secondary"
              icon={<Upload aria-hidden="true" className="h-4 w-4" />}
              onClick={() => uploadInputRef.current?.click()}
            >
              Upload an image
            </Button>
          </div>

          <fieldset className="space-y-2">
            <legend className="type-label">OCR languages</legend>
            {OCR_LANGUAGE_OPTIONS.map((option) => (
              <div key={option.code} className="flex items-start gap-3">
                <input
                  id={`${baseId}-lang-${option.code}`}
                  type="checkbox"
                  checked={languages.includes(option.code)}
                  onChange={(event) => toggleLanguage(option.code, event.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-primary-dark"
                />
                <div>
                  <label
                    htmlFor={`${baseId}-lang-${option.code}`}
                    className="type-body-sm font-medium"
                  >
                    {option.label}
                  </label>
                  <p className="type-caption">{option.note}</p>
                </div>
              </div>
            ))}
            <p className="type-caption">
              Default is English + French, since Moroccan packaging is commonly French and product
              names are often English. More languages are slower; Arabic and low-quality photos may
              read poorly.
            </p>
            {languages.length === 0 ? (
              <p role="alert" className="text-body-sm font-medium text-error-strong">
                Select at least one language to run OCR.
              </p>
            ) : null}
          </fieldset>

          <div className="flex items-start gap-3">
            <input
              id={`${baseId}-preprocess`}
              type="checkbox"
              checked={preprocess}
              onChange={(event) => setPreprocess(event.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-primary-dark"
            />
            <div>
              <label htmlFor={`${baseId}-preprocess`} className="type-body-sm font-medium">
                Enhance image before OCR (recommended)
              </label>
              <p className="type-caption">
                Local grayscale + contrast enhancement, small photos upscaled, very large ones
                capped. Your original preview above is unchanged.
              </p>
            </div>
          </div>

          {qualityHints.length > 0 ? (
            <Alert variant="info" title="Photo quality hints (approximate)">
              <ul className="list-disc space-y-1 pl-5">
                {qualityHints.map((hint) => (
                  <li key={hint}>{hint}</li>
                ))}
              </ul>
            </Alert>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            {phase === 'running' ? (
              <Button
                variant="danger"
                icon={<Square aria-hidden="true" className="h-4 w-4" />}
                onClick={cancelRun}
              >
                Cancel OCR
              </Button>
            ) : (
              <Button
                icon={<ScanText aria-hidden="true" className="h-4 w-4" />}
                onClick={runOcr}
                disabled={!file || languages.length === 0}
              >
                {phase === 'error' || phase === 'empty' || phase === 'cancelled'
                  ? 'Retry OCR'
                  : phase === 'done'
                    ? 'Run OCR again'
                    : 'Run OCR'}
              </Button>
            )}
          </div>

          {phase === 'running' ? (
            <div className="space-y-2">
              <p
                aria-live="polite"
                role="status"
                className="type-body-sm text-text-secondary-strong"
              >
                {friendlyStatus(progress.status || 'Preparing image')} —{' '}
                {Math.round(progress.progress * 100)}%
              </p>
              <div
                role="progressbar"
                aria-label="OCR progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(progress.progress * 100)}
                className="h-2.5 w-full overflow-hidden rounded-full bg-surface-secondary"
              >
                <div
                  className="h-full rounded-full bg-primary-dark transition-[width]"
                  style={{ width: `${Math.round(progress.progress * 100)}%` }}
                />
              </div>
            </div>
          ) : null}

          {phase === 'cancelled' ? (
            <Alert variant="info" title="OCR cancelled">
              <p>
                Recognition was stopped and the OCR worker terminated. You can retry when ready.
              </p>
            </Alert>
          ) : null}
        </Card>

        <div className="space-y-5">
          {phase === 'empty' ? (
            <Alert variant="warning" title="No text could be read">
              <p>
                OCR found no readable text. Improve lighting, tap to focus, fill the frame with the
                packaging, avoid glare, then retry — or type the packaging text manually below.
              </p>
            </Alert>
          ) : null}
          {phase === 'error' && errorMessage ? (
            <Alert variant="error" title="OCR failed">
              <p>{errorMessage}</p>
              <p className="mt-1">You can also type the packaging text manually below.</p>
            </Alert>
          ) : null}

          {showEditor ? (
            <Card aria-labelledby="ocr-text-heading" className="space-y-4">
              <h2 id="ocr-text-heading" className="type-h3">
                Extracted text
              </h2>
              {confidence !== null ? (
                <p className="type-caption">
                  Tesseract confidence ≈ {Math.round(confidence)}% — extraction quality only, not
                  verification.
                </p>
              ) : null}
              <div className="space-y-1.5">
                <p className="type-label">Raw OCR text (verbatim)</p>
                <pre className="type-body-sm max-h-48 overflow-auto rounded-md border border-border bg-surface-secondary p-3 whitespace-pre-wrap">
                  {originalText || '(no text read)'}
                </pre>
              </div>
              <div className="space-y-1.5">
                <label htmlFor={`${baseId}-corrected`} className="type-label block">
                  Corrected text
                </label>
                <textarea
                  id={`${baseId}-corrected`}
                  value={correctedText}
                  onChange={(event) => setCorrectedText(event.target.value)}
                  placeholder="Type or correct the packaging text here"
                  rows={6}
                  className={inputClasses}
                />
                <p className="type-caption">
                  {correctedText.length} characters · {wordCount} words. Correct every error against
                  the packaging before submitting.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}
                  onClick={() => applyCandidates(extractOcrCandidates(correctedText))}
                >
                  Re-extract fields from corrected text
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Copy aria-hidden="true" className="h-4 w-4" />}
                  onClick={copyCorrected}
                  disabled={!correctedText}
                >
                  {copied ? 'Copied' : 'Copy corrected text'}
                </Button>
              </div>

              <h3 className="type-h3">Candidate fields</h3>
              <p className="type-body-sm text-text-secondary-strong">
                Proposed only from text actually read — empty means not detected, never guessed.
                Every field is unverified: check it against your packaging.
              </p>
              {candidateField('productName', 'Product name')}
              {candidateField('manufacturer', 'Manufacturer')}
              <div className="space-y-1.5">
                <label
                  htmlFor={`${baseId}-ingredients`}
                  className="type-label flex flex-wrap items-center gap-2"
                >
                  Active ingredients
                  <Badge variant="warning">Unverified</Badge>
                </label>
                <input
                  id={`${baseId}-ingredients`}
                  value={ingredientsText}
                  onChange={(event) => setIngredientsText(event.target.value)}
                  placeholder="Not detected — comma-separated, as printed"
                  className={inputClasses}
                />
              </div>
              {candidateField(
                'strength',
                'Strength (text found)',
                'Strength-like text read from the packaging — not a dosage instruction.',
              )}
              {candidateField('otherText', 'Other visible text')}

              <Button
                icon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
                onClick={submitForMatching}
                disabled={!canSubmit || matchState === 'searching'}
                loading={matchState === 'searching'}
              >
                Submit corrected info for matching
              </Button>
            </Card>
          ) : phase !== 'running' ? (
            <Card className="space-y-2">
              <h2 className="type-h3">Extracted text</h2>
              <p className="type-body-sm text-text-secondary-strong">
                Choose a packaging photo and run OCR. The raw text, editable corrections and
                candidate fields will appear here for you to verify.
              </p>
            </Card>
          ) : null}

          {matchState === 'error' ? (
            <Alert variant="error" title="Matching failed">
              <p>The catalog could not be searched just now. Nothing was identified.</p>
            </Alert>
          ) : null}

          {matchState === 'done' ? (
            <Card aria-labelledby="ocr-matches-heading" className="space-y-4">
              <h2 id="ocr-matches-heading" className="type-h3">
                Possible matches (provisional)
              </h2>
              <Alert variant="warning" title="Unverified — confirmation required">
                <p>
                  These are possible matches from your corrected product name only. OCR text and a
                  catalog match do not prove medicine identity, and this demo catalog is not
                  authoritative. Compare name, manufacturer and packaging details with your box.
                </p>
              </Alert>
              {matches.length === 0 ? (
                <div className="space-y-3">
                  <p className="type-body-sm">
                    No catalog record matches that product name. Nothing is guessed from the OCR
                    text.
                  </p>
                  <ul className="type-body-sm list-disc space-y-1 pl-5">
                    <li>Check the spelling against the packaging and submit again.</li>
                    <li>Browse the catalog, or verify the packaging with a pharmacist.</li>
                  </ul>
                  <Link
                    to="/medicines"
                    className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
                  >
                    Browse catalog
                  </Link>
                </div>
              ) : (
                <ul className="space-y-3">
                  {matches.map((match) => (
                    <li
                      key={match.id}
                      className="rounded-lg border border-border bg-surface-secondary p-4"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                          <Pill aria-hidden="true" className="h-6 w-6" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="type-h3 break-words">{match.brandName}</h3>
                          <p className="type-body-sm text-text-secondary-strong">
                            {match.genericName} · {match.manufacturer} · {match.form}
                            {match.strength ? ` · ${match.strength}` : ''}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {match.verificationStatus === 'demo' ? (
                              <Badge variant="warning">Demo</Badge>
                            ) : null}
                            <VerificationBadge status={match.verificationStatus} />
                          </div>
                        </div>
                      </div>
                      <Button
                        variant={selectedMatchId === match.id ? 'primary' : 'secondary'}
                        size="sm"
                        className="mt-3"
                        aria-pressed={selectedMatchId === match.id}
                        onClick={() => {
                          setSelectedMatchId(match.id);
                          setConfirmed(false);
                        }}
                      >
                        {selectedMatchId === match.id
                          ? 'Selected as possible match'
                          : 'This might be it'}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}

              {selectedMatch ? (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <input
                      id={`${baseId}-confirm`}
                      type="checkbox"
                      checked={confirmed}
                      onChange={(event) => setConfirmed(event.target.checked)}
                      aria-describedby={`${baseId}-confirm-hint`}
                      className="mt-1 h-5 w-5 shrink-0 accent-primary-dark"
                    />
                    <div>
                      <label htmlFor={`${baseId}-confirm`} className="type-body-sm font-medium">
                        I compared the name, manufacturer and packaging details with my box and they
                        match.
                      </label>
                      <p id={`${baseId}-confirm-hint`} className="type-caption mt-1">
                        The details link unlocks only after this confirmation.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {confirmed ? (
                      <Link
                        to={`/medicines/${selectedMatch.id}`}
                        aria-label={`View details for ${selectedMatch.brandName}`}
                        className={`${linkButtonClasses} bg-primary-dark text-surface shadow-card hover:bg-primary-darker`}
                      >
                        View details
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </Link>
                    ) : (
                      <Button disabled aria-describedby={`${baseId}-confirm-hint`}>
                        View details
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="secondary"
                      icon={<TriangleAlert aria-hidden="true" className="h-4 w-4" />}
                      onClick={() => {
                        setSelectedMatchId(null);
                        setConfirmed(false);
                      }}
                    >
                      This doesn’t match
                    </Button>
                  </div>
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
