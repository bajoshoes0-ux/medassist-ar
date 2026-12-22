/**
 * Scan result panel (PROMPT 06, matching engine PROMPT 08): the barcode
 * (camera or manual entry) goes through MedicineIdentificationService.
 * A barcode alone yields an *uncertain* result — presence of a barcode
 * is not proof of identity — and the detail link stays gated behind
 * the packaging-comparison confirmation in MatchingResults. Unknown
 * codes never get an invented identity; demo records keep their
 * Demo / verification-status badges.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Barcode, RotateCcw, SearchX } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import {
  CatalogMedicineIdentificationService,
  type MedicineIdentificationService,
  type MedicineMatchResult,
} from '../../services/matching';
import { medicineService, type MedicineService } from '../../services/medicineService';
import { MatchingResults } from '../identification/MatchingResults';
import type { ScannedCode } from './useBarcodeScanner';

type LookupState =
  { status: 'loading' } | { status: 'result'; result: MedicineMatchResult } | { status: 'error' };

export interface ScannerResultPanelProps {
  code: ScannedCode;
  service?: MedicineService;
  /** Injectable identification service (defaults to catalog matching). */
  identificationService?: MedicineIdentificationService;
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
  identificationService,
  onScanAgain,
  onReset,
}: ScannerResultPanelProps) {
  const identifier = useMemo(
    () => identificationService ?? new CatalogMedicineIdentificationService(service),
    [identificationService, service],
  );
  const [lookupAttempt, setLookupAttempt] = useState(0);
  const lookupKey = `${code.value}#${lookupAttempt}`;
  const [lookupRecord, setLookupRecord] = useState<{ key: string; state: LookupState }>({
    key: '',
    state: { status: 'loading' },
  });
  // Keyed state: a new code/attempt reads as loading until its own
  // identification resolves, without synchronous setState in an effect.
  const lookup: LookupState =
    lookupRecord.key === lookupKey ? lookupRecord.state : { status: 'loading' };

  useEffect(() => {
    let cancelled = false;
    identifier
      .identify({ barcode: code.value })
      .then((result) => {
        if (!cancelled) setLookupRecord({ key: lookupKey, state: { status: 'result', result } });
      })
      .catch(() => {
        if (!cancelled) setLookupRecord({ key: lookupKey, state: { status: 'error' } });
      });
    return () => {
      cancelled = true;
    };
  }, [code.value, identifier, lookupKey]);

  const result = lookup.status === 'result' ? lookup.result : null;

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
            Checking this code against the catalog…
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

      {result?.status === 'not_found' ? (
        <div className="space-y-3">
          <Alert variant="warning" title="Unknown product">
            <p>
              No catalog record matches barcode{' '}
              <span className="font-mono font-semibold">{code.value}</span>. MedAssist AR cannot
              identify this product, and no identity is guessed from the code alone.
            </p>
          </Alert>
          <ul className="type-body-sm list-disc space-y-1 ps-5">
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

      {result && result.status !== 'not_found' ? (
        <div className="space-y-4">
          <MatchingResults result={result} noneLabel="This doesn’t match" />
          <div className="flex flex-wrap gap-2">
            <Button
              variant="ghost"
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
    </Card>
  );
}
