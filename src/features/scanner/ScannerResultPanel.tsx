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
import { Barcode, ExternalLink, Layers, RotateCcw, SearchX } from 'lucide-react';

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
import {
  FrenchBdpmProvider,
  type MedicineDataProvider,
  type MedicineSearchResult,
} from '../../services/providers';
import { ImmersiveMedicineCards } from '../immersive';
import { isFrenchCipCode } from './barcode';
import { MatchingResults } from '../identification/MatchingResults';
import type { ScannedCode } from './useBarcodeScanner';

type LookupState =
  { status: 'loading' } | { status: 'result'; result: MedicineMatchResult } | { status: 'error' };

export interface ScannerResultPanelProps {
  code: ScannedCode;
  service?: MedicineService;
  /** Injectable identification service (defaults to catalog matching). */
  identificationService?: MedicineIdentificationService;
  /** Injectable French BDPM provider (tests avoid the index fetch). */
  franceProvider?: MedicineDataProvider;
  /** Clear the result and restart the camera. */
  onScanAgain: () => void;
  /** Clear the result without restarting the camera. */
  onReset: () => void;
}

const linkButtonClasses =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap transition';

const AMMPS_URL = 'https://ammps.gov.ma/recherche-medicaments';

export function ScannerResultPanel({
  code,
  service = medicineService,
  identificationService,
  franceProvider,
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

  // French BDPM lookup in parallel for CIP codes (3400…): a French
  // record is France-authorised reference data, never proof of
  // Moroccan registration or identity — confirmation gate applies.
  const [franceRecord, setFranceRecord] = useState<{
    key: string;
    state: { status: 'error' } | { status: 'done'; results: MedicineSearchResult[] };
  }>({ key: '', state: { status: 'done', results: [] } });
  const france:
    { status: 'idle' | 'loading' | 'error' } | { status: 'done'; results: MedicineSearchResult[] } =
    !isFrenchCipCode(code.value)
      ? { status: 'idle' }
      : franceRecord.key === code.value
        ? franceRecord.state
        : { status: 'loading' };
  const [franceConfirmed, setFranceConfirmed] = useState(false);
  const [immersiveFrance, setImmersiveFrance] = useState<MedicineSearchResult | null>(null);
  useEffect(() => {
    if (!isFrenchCipCode(code.value)) return;
    let cancelled = false;
    const provider = franceProvider ?? new FrenchBdpmProvider();
    provider
      .searchByBarcode?.(code.value.replace(/\D/g, ''))
      .then((results) => {
        if (!cancelled)
          setFranceRecord({ key: code.value, state: { status: 'done', results: results ?? [] } });
      })
      .catch(() => {
        if (!cancelled) setFranceRecord({ key: code.value, state: { status: 'error' } });
      });
    return () => {
      cancelled = true;
    };
  }, [code.value, franceProvider]);
  const franceMatch = france.status === 'done' ? france.results[0] : undefined;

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

      {result?.status === 'not_found' && !franceMatch ? (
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
            <li>Moroccan products: check the official AMMPS database manually (no public API).</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/medicines"
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              <SearchX aria-hidden="true" className="h-4 w-4" />
              Browse catalog
            </Link>
            <Link
              to={`/medicines?external=${encodeURIComponent(code.value)}`}
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              <SearchX aria-hidden="true" className="h-4 w-4" />
              Search France / external references
            </Link>
            <a
              href={AMMPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${linkButtonClasses} border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary`}
            >
              Check AMMPS (Morocco) manually
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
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

      {isFrenchCipCode(code.value) && france.status === 'loading' ? (
        <p role="status" className="type-body-sm text-text-secondary-strong">
          Recherche dans la base française BDPM (ANSM)…
        </p>
      ) : null}
      {isFrenchCipCode(code.value) && france.status === 'error' ? (
        <Alert variant="warning" title="Base française BDPM indisponible">
          <p>
            The French reference index could not be loaded. Nothing was identified from it — check
            your connection, the packaging, or AMMPS for Moroccan products.
          </p>
        </Alert>
      ) : null}
      {franceMatch ? (
        <div className="space-y-3 rounded-lg border border-accent bg-info-soft p-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="info">France — BDPM (ANSM)</Badge>
            <Badge variant="warning">Non vérifié / Unverified</Badge>
            <Badge variant="neutral">CIP13 {franceMatch.barcode ?? code.value}</Badge>
          </div>
          <p className="type-h3 break-words">{franceMatch.brandName}</p>
          <p className="type-body-sm text-text-secondary-strong">
            {[franceMatch.manufacturer, franceMatch.form, franceMatch.description]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {franceMatch.activeIngredients.length > 0 ? (
            <p className="type-body-sm">
              <span className="font-semibold">Composition : </span>
              {franceMatch.activeIngredients.join(', ')}
            </p>
          ) : null}
          <Alert variant="warning" title="Référence France — pas un enregistrement au Maroc">
            <p>
              Ce code correspond à une présentation autorisée en France dans la BDPM. Un code-barres
              seul ne prouve pas l’identité du produit : comparez le nom, le laboratoire et la
              présentation avec votre boîte. Aucun conseil de posologie.
            </p>
          </Alert>
          <label className="type-body-sm flex min-h-11 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5 h-5 w-5 shrink-0 accent-primary-dark"
              checked={franceConfirmed}
              onChange={(event) => setFranceConfirmed(event.target.checked)}
            />
            <span>
              J’ai comparé le nom, le laboratoire et la présentation avec mon emballage / I compared
              the name, manufacturer and presentation with my packaging.
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button
              icon={<Layers aria-hidden="true" className="h-4 w-4" />}
              disabled={!franceConfirmed}
              onClick={() => setImmersiveFrance(franceMatch)}
            >
              Cartes immersives / Immersive cards
            </Button>
            <a
              href={franceMatch.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 px-2 text-body-sm font-semibold text-primary-dark underline"
            >
              Source BDPM
              <ExternalLink aria-hidden="true" className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : null}
      {immersiveFrance ? (
        <ImmersiveMedicineCards
          medicine={{
            brandName: immersiveFrance.brandName,
            genericName: immersiveFrance.genericName || undefined,
            manufacturer: immersiveFrance.manufacturer || undefined,
            form: immersiveFrance.form || undefined,
            activeIngredients: immersiveFrance.activeIngredients,
            presentationLabel: immersiveFrance.description,
            description: immersiveFrance.description,
            barcode: immersiveFrance.barcode,
            sourceName: immersiveFrance.sourceName,
            sourceUrl: immersiveFrance.sourceUrl,
            verificationStatus: immersiveFrance.verificationStatus,
            countryContext: immersiveFrance.countryContext,
          }}
          onClose={() => setImmersiveFrance(null)}
        />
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
