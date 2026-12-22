import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  Barcode,
  CircleCheck,
  Pill,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';

import {
  demoStatusLabel,
  formatDemoScanDate,
  getDemoScanByMedicineId,
} from '../../data/demo/demoData';
import { Disclaimer } from '../../components/shared/Disclaimer';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { medicineService, type MedicineService } from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { VerificationBadge } from './VerificationBadge';
import { verificationStatusLabel } from './verificationStatus';

type DetailState =
  | { key: string; status: 'error' }
  | { key: string; status: 'unknown' }
  | { key: string; status: 'ready'; medicine: Medicine };

const NOT_AVAILABLE = 'Not available';

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="type-label text-text-secondary-strong">{label}</dt>
      <dd className="type-body mt-1 break-words">{children}</dd>
    </div>
  );
}

/**
 * Warnings/storage are only shown as fact for verified records. Demo and
 * unverified records get an explicit honest state — never invented text.
 */
function VerifiedListSection({
  title,
  medicine,
  items,
  unverifiedMessage,
}: {
  title: string;
  medicine: Medicine;
  items: string[];
  unverifiedMessage: string;
}) {
  const isVerified = medicine.verificationStatus === 'verified';
  return (
    <section aria-label={title} className="space-y-2">
      <h2 className="type-h2">{title}</h2>
      <Card>
        {isVerified && items.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5">
            {items.map((item) => (
              <li key={item} className="type-body-sm">
                {item}
              </li>
            ))}
          </ul>
        ) : isVerified ? (
          <p className="type-body-sm text-text-secondary-strong">
            None listed in the verified source for this record.
          </p>
        ) : (
          <p className="type-body-sm text-text-primary">{unverifiedMessage}</p>
        )}
      </Card>
    </section>
  );
}

function MedicineDetails({ medicine }: { medicine: Medicine }) {
  const demoScan = getDemoScanByMedicineId(medicine.id);
  const isDemo = medicine.verificationStatus === 'demo';

  return (
    <>
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="type-h1 break-words">{medicine.brandName}</h1>
          {isDemo ? <Badge variant="warning">Demonstration data</Badge> : null}
          <VerificationBadge status={medicine.verificationStatus} />
          {demoScan ? (
            <Badge
              variant={demoScan.status === 'identified' ? 'success' : 'warning'}
              icon={
                demoScan.status === 'identified' ? (
                  <CircleCheck aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <TriangleAlert aria-hidden="true" className="h-3.5 w-3.5" />
                )
              }
            >
              {demoStatusLabel(demoScan.status)}
            </Badge>
          ) : null}
        </div>
        <p className="type-body text-text-secondary-strong">
          {medicine.genericName} · {medicine.manufacturer}
        </p>
        {isDemo ? (
          <p className="type-body text-text-secondary-strong">
            Fictitious example record from the demonstration dataset. This is not a real product,
            not one of your medicines, and not clinical information.
          </p>
        ) : null}
        {medicine.description ? <p className="type-body">{medicine.description}</p> : null}
      </header>

      <Card>
        <dl className="grid gap-4 sm:grid-cols-2">
          <DetailField label="Brand name">{medicine.brandName}</DetailField>
          <DetailField label="Generic name">{medicine.genericName}</DetailField>
          <DetailField label="Manufacturer">{medicine.manufacturer}</DetailField>
          <DetailField label="Active ingredients">
            {medicine.activeIngredients.join(', ')}
          </DetailField>
          <DetailField label="Form">{medicine.form}</DetailField>
          <DetailField label="Strength">{medicine.strength ?? NOT_AVAILABLE}</DetailField>
          {medicine.barcode ? (
            <DetailField label="Barcode">
              <span className="inline-flex items-center gap-2">
                <Barcode aria-hidden="true" className="h-5 w-5 text-primary-dark" />
                <code className="font-semibold">{medicine.barcode}</code>
                {isDemo ? <span className="text-text-secondary-strong">(demo barcode)</span> : null}
              </span>
            </DetailField>
          ) : null}
          <DetailField label="Verification status">
            {verificationStatusLabel(medicine.verificationStatus)}
          </DetailField>
          {demoScan ? (
            <DetailField label="Demo scan date">
              <time dateTime={demoScan.scannedAt}>{formatDemoScanDate(demoScan.scannedAt)}</time>
            </DetailField>
          ) : null}
        </dl>
      </Card>

      <VerifiedListSection
        title="Warnings"
        medicine={medicine}
        items={medicine.warnings}
        unverifiedMessage="Warnings not verified for this record — check packaging / ask a pharmacist."
      />
      <VerifiedListSection
        title="Storage instructions"
        medicine={medicine}
        items={medicine.storageInstructions}
        unverifiedMessage="Storage instructions not verified for this record — check packaging / ask a pharmacist."
      />

      <section aria-label="Source" className="space-y-2">
        <h2 className="type-h2">Source</h2>
        <Card>
          <dl className="grid gap-4 sm:grid-cols-2">
            <DetailField label="Source">{medicine.sourceName}</DetailField>
            <DetailField label="Last verified">
              {medicine.lastVerifiedAt ? (
                <time dateTime={medicine.lastVerifiedAt}>
                  {formatDemoScanDate(medicine.lastVerifiedAt)}
                </time>
              ) : (
                'Not verified'
              )}
            </DetailField>
            {medicine.sourceUrl ? (
              <DetailField label="Source link">
                <a
                  href={medicine.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-primary-dark underline"
                >
                  View source
                </a>
              </DetailField>
            ) : null}
          </dl>
        </Card>
      </section>

      <Card className="border-accent bg-info-soft">
        <div className="flex gap-3">
          <ShieldCheck aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-primary-dark" />
          <p className="type-body-sm text-text-primary">
            Always verify the name and expiry date on the physical packaging. If you are uncertain
            about a medicine, consult a qualified healthcare professional or pharmacist. MedAssist
            AR never diagnoses, prescribes, or recommends dosage.
          </p>
        </div>
      </Card>
    </>
  );
}

/**
 * /medicines/:id — structured detail for one catalog record (PROMPT 05).
 *
 * Data comes through the `MedicineService` abstraction. Unknown ids get a
 * clear unknown-product state; nothing is invented for them.
 */
export function MedicineDetailPage({ service = medicineService }: { service?: MedicineService }) {
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<DetailState | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  // Loading is derived: until the effect resolves for the current
  // id/reload key, there is no matching result to show.
  const requestKey = `${id ?? ''}|${reloadCount}`;
  const state: DetailState | { status: 'loading' } = !id
    ? { key: requestKey, status: 'unknown' }
    : result && result.key === requestKey
      ? result
      : { status: 'loading' };

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    service
      .getMedicineById(id)
      .then((medicine) => {
        if (cancelled) return;
        setResult(
          medicine
            ? { key: requestKey, status: 'ready', medicine }
            : { key: requestKey, status: 'unknown' },
        );
      })
      .catch(() => {
        if (!cancelled) setResult({ key: requestKey, status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [service, id, requestKey]);

  return (
    <div className="space-y-5">
      <Link
        to="/medicines"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-body-sm font-semibold text-primary-dark transition hover:bg-surface-secondary"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Back to My Medicines
      </Link>

      {state.status === 'loading' ? (
        <>
          <h1 className="type-h1">Medicine details</h1>
          <div aria-busy="true" className="space-y-4">
            <p role="status" className="type-body-sm text-text-secondary-strong">
              Loading medicine…
            </p>
            <Card aria-hidden="true">
              <div className="space-y-3">
                <Skeleton variant="text" className="w-1/2" />
                <Skeleton variant="text" className="w-2/3" />
                <Skeleton variant="text" className="w-1/3" />
              </div>
            </Card>
          </div>
        </>
      ) : null}

      {state.status === 'error' ? (
        <>
          <h1 className="type-h1">Medicine details</h1>
          <Alert variant="error" title="Could not load this medicine">
            <p>
              Something went wrong while loading the record. Nothing is shown rather than guessing.
            </p>
            <Button
              variant="secondary"
              className="mt-3"
              onClick={() => setReloadCount((count) => count + 1)}
            >
              Retry
            </Button>
          </Alert>
        </>
      ) : null}

      {state.status === 'unknown' ? (
        <>
          <header className="space-y-3">
            <h1 className="type-h1">Medicine details</h1>
            <p className="type-body text-text-secondary-strong">
              Requested medicine id:{' '}
              <code className="font-semibold break-all text-text-primary">{id}</code>
            </p>
          </header>
          <EmptyState
            icon={Pill}
            title="Unknown medicine"
            description="No medicine data exists for this id in the catalog, and no information is invented for it. Browse the catalog, or scan the packaging when the scanner arrives."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link
                  to="/medicines"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary-dark px-5 text-body-sm font-semibold whitespace-nowrap text-surface shadow-card transition hover:bg-primary-darker"
                >
                  Back to catalog
                </Link>
                <Link
                  to="/scanner"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface px-5 text-body-sm font-semibold whitespace-nowrap text-text-primary shadow-card transition hover:border-accent hover:bg-surface-secondary"
                >
                  <ScanLine aria-hidden="true" className="h-4 w-4" />
                  Scan a medicine
                </Link>
              </div>
            }
          />
        </>
      ) : null}

      {state.status === 'ready' ? <MedicineDetails medicine={state.medicine} /> : null}

      <Disclaimer />
    </div>
  );
}
