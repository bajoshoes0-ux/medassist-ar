/**
 * Scan result panel (PROMPT 06): catalog lookup + safety confirmation.
 *
 * Safety rules:
 * - A barcode match alone does NOT prove medicine identity. The detail
 *   link stays gated behind an explicit confirmation that the user
 *   compared the record with their physical packaging.
 * - An uncertain or mismatched result is never classified as verified;
 *   "This doesn't match" leads to verify-packaging / ask-a-pharmacist
 *   guidance, and an unknown code never gets an invented identity.
 * - Demo records keep their Demo / verification-status badges.
 */
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Barcode, Pill, RotateCcw, SearchX, TriangleAlert } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { medicineService, type MedicineService } from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { VerificationBadge } from '../medicines/VerificationBadge';
import type { ScannedCode } from './useBarcodeScanner';

type LookupState =
  | { status: 'loading' }
  | { status: 'match'; medicine: Medicine }
  | { status: 'unknown' }
  | { status: 'error' };

export interface ScannerResultPanelProps {
  code: ScannedCode;
  service?: MedicineService;
  /** Clear the result and restart the camera. */
  onScanAgain: () => void;
  /** Clear the result without restarting the camera. */
  onReset: () => void;
}

const linkButtonClasses =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap transition';

export function ScannerResultPanel({
  code,
  service = medicineService,
  onScanAgain,
  onReset,
}: ScannerResultPanelProps) {
  const [lookupAttempt, setLookupAttempt] = useState(0);
  const lookupKey = `${code.value}#${lookupAttempt}`;
  const [lookupRecord, setLookupRecord] = useState<{ key: string; state: LookupState }>({
    key: '',
    state: { status: 'loading' },
  });
  // Keyed state: a new code/attempt reads as loading until its own
  // lookup resolves, without synchronous setState in an effect.
  const lookup: LookupState =
    lookupRecord.key === lookupKey ? lookupRecord.state : { status: 'loading' };
  const [confirmed, setConfirmed] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const confirmId = useId();
  const confirmHintId = useId();

  // Confirmation/mismatch start false and the panel is keyed by code in
  // the page (and unmounts on reset), so a new code is never pre-confirmed.

  useEffect(() => {
    let cancelled = false;
    service
      .getMedicineByBarcode(code.value)
      .then((medicine) => {
        if (cancelled) return;
        setLookupRecord({
          key: lookupKey,
          state: medicine ? { status: 'match', medicine } : { status: 'unknown' },
        });
      })
      .catch(() => {
        if (!cancelled) setLookupRecord({ key: lookupKey, state: { status: 'error' } });
      });
    return () => {
      cancelled = true;
    };
  }, [code.value, lookupKey, service]);

  return (
    <Card aria-labelledby="scanner-result-heading" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="scanner-result-heading" className="type-h3 flex items-center gap-2">
          <Barcode aria-hidden="true" className="h-5 w-5 text-primary-dark" />
          {code.source === 'camera' ? 'Scanned code' : 'Entered code'}
        </h2>
        <div className="flex flex-wrap gap-2">
          {code.format ? <Badge variant="info">{code.format}</Badge> : null}
          <Badge variant="neutral">{code.source === 'camera' ? 'Camera' : 'Manual entry'}</Badge>
        </div>
      </div>

      <p className="type-body break-all">
        <span className="type-label text-text-secondary-strong">Barcode value: </span>
        <span className="font-mono font-semibold">{code.value}</span>
      </p>

      {lookup.status === 'loading' ? (
        <div aria-busy="true" className="space-y-2">
          <p role="status" className="type-body-sm text-text-secondary-strong">
            Looking this code up in the catalog…
          </p>
          <Skeleton variant="text" className="w-2/3" />
          <Skeleton variant="text" className="w-1/2" />
        </div>
      ) : null}

      {lookup.status === 'error' ? (
        <Alert variant="error" title="Lookup failed">
          <p>The catalog could not be checked just now. Nothing was identified.</p>
          <Button
            variant="secondary"
            size="sm"
            className="mt-3"
            onClick={() => setLookupAttempt((attempt) => attempt + 1)}
          >
            Try lookup again
          </Button>
        </Alert>
      ) : null}

      {lookup.status === 'unknown' ? (
        <div className="space-y-3">
          <Alert variant="warning" title="Unknown product">
            <p>
              No catalog record matches barcode{' '}
              <span className="font-mono font-semibold">{code.value}</span>. MedAssist AR cannot
              identify this product, and no identity is guessed from the code alone.
            </p>
          </Alert>
          <ul className="type-body-sm list-disc space-y-1 pl-5">
            <li>Check the digits against the packaging and try manual entry again.</li>
            <li>Browse the catalog to see whether the product is listed under another name.</li>
            <li>Verify the physical packaging, and ask a pharmacist if you are unsure.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/medicines"
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              <SearchX aria-hidden="true" className="h-4 w-4" />
              Browse catalog
            </Link>
            <Button
              variant="secondary"
              icon={<RotateCcw aria-hidden="true" className="h-4 w-4" />}
              onClick={onScanAgain}
            >
              Scan again
            </Button>
            <Button variant="ghost" onClick={onReset}>
              Clear result
            </Button>
          </div>
        </div>
      ) : null}

      {lookup.status === 'match' && !mismatch ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-surface-secondary p-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                <Pill aria-hidden="true" className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="type-h3 break-words">{lookup.medicine.brandName}</h3>
                <p className="type-body-sm text-text-secondary-strong">
                  {lookup.medicine.genericName}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {lookup.medicine.verificationStatus === 'demo' ? (
                <Badge variant="warning">Demo</Badge>
              ) : null}
              <VerificationBadge status={lookup.medicine.verificationStatus} />
            </div>
            <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <dt className="type-label text-text-secondary-strong">Manufacturer</dt>
                <dd className="type-body-sm mt-0.5">{lookup.medicine.manufacturer}</dd>
              </div>
              <div>
                <dt className="type-label text-text-secondary-strong">Form</dt>
                <dd className="type-body-sm mt-0.5">{lookup.medicine.form}</dd>
              </div>
              {lookup.medicine.strength ? (
                <div>
                  <dt className="type-label text-text-secondary-strong">Strength</dt>
                  <dd className="type-body-sm mt-0.5">{lookup.medicine.strength}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <Alert variant="warning" title="Confirm this is your product">
            <p>
              A barcode match alone does not prove medicine identity — compare the product name,
              manufacturer, packaging and other visible details with your box before continuing.
              {lookup.medicine.verificationStatus === 'demo'
                ? ' This is a fictitious demonstration record, not a real product.'
                : ''}
            </p>
          </Alert>

          <div className="flex items-start gap-3">
            <input
              id={confirmId}
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              aria-describedby={confirmHintId}
              className="mt-1 h-5 w-5 shrink-0 accent-primary-dark"
            />
            <div>
              <label htmlFor={confirmId} className="type-body-sm font-medium">
                I compared the name, manufacturer and packaging details with my box and they match.
              </label>
              <p id={confirmHintId} className="type-caption mt-1">
                The details link unlocks only after this confirmation. If anything differs, choose
                “This doesn’t match” instead.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {confirmed ? (
              <Link
                to={`/medicines/${lookup.medicine.id}`}
                aria-label={`View details for ${lookup.medicine.brandName}`}
                className={`${linkButtonClasses} bg-primary-dark text-surface shadow-card hover:bg-primary-darker`}
              >
                View details
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <Button disabled aria-describedby={confirmHintId}>
                View details
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Button>
            )}
            <Button
              variant="secondary"
              icon={<TriangleAlert aria-hidden="true" className="h-4 w-4" />}
              onClick={() => setMismatch(true)}
            >
              This doesn’t match
            </Button>
            <Button
              variant="ghost"
              icon={<RotateCcw aria-hidden="true" className="h-4 w-4" />}
              onClick={onScanAgain}
            >
              Scan again
            </Button>
          </div>
        </div>
      ) : null}

      {lookup.status === 'match' && mismatch ? (
        <div className="space-y-3">
          <Alert variant="error" title="Not confirmed as your product">
            <p>
              Because the details do not match your packaging, this result is not treated as an
              identification. Do not rely on the matched record for your medicine.
            </p>
          </Alert>
          <ul className="type-body-sm list-disc space-y-1 pl-5">
            <li>Verify the name, manufacturer and strength printed on your physical packaging.</li>
            <li>Try scanning again, or type the barcode digits manually to rule out a misread.</li>
            <li>Ask a pharmacist or healthcare professional if you are unsure what you have.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              icon={<RotateCcw aria-hidden="true" className="h-4 w-4" />}
              onClick={onScanAgain}
            >
              Scan again
            </Button>
            <Link
              to="/medicines"
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              Browse catalog
            </Link>
            <Button variant="ghost" onClick={onReset}>
              Clear result
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
