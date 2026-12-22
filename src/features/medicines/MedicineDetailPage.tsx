import { Link, useParams } from 'react-router';
import { ArrowLeft, CircleCheck, Pill, ShieldCheck, TriangleAlert } from 'lucide-react';

import {
  demoStatusLabel,
  formatDemoScanDate,
  getDemoScanByMedicineId,
} from '../../data/demo/demoData';
import { Disclaimer } from '../../components/shared/Disclaimer';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

/**
 * /medicines/:id — demo-data display only (PROMPT 04).
 *
 * When the id matches a demonstration medicine, its demo fields are
 * shown with a clear "Demonstration data" label. Unknown ids keep the
 * honest no-data state. Nothing is invented, and no dosage or usage
 * information is shown.
 */
export function MedicineDetailPage() {
  const { id } = useParams<{ id: string }>();
  const demoScan = id ? getDemoScanByMedicineId(id) : undefined;

  return (
    <div className="space-y-5">
      <Link
        to="/medicines"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-body-sm font-semibold text-primary-dark transition hover:bg-surface-secondary"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Back to My Medicines
      </Link>

      {demoScan ? (
        <>
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="type-h1">{demoScan.medicine.name}</h1>
              <Badge variant="warning">Demonstration data</Badge>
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
            </div>
            <p className="type-body text-text-secondary-strong">
              Example record from the demonstration dataset. This is not one of your medicines and
              real medicine data is not connected yet.
            </p>
          </header>

          <Card>
            <dl className="grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="type-label text-text-secondary-strong">Manufacturer</dt>
                <dd className="type-body mt-1">{demoScan.medicine.manufacturer}</dd>
              </div>
              <div>
                <dt className="type-label text-text-secondary-strong">Form</dt>
                <dd className="type-body mt-1">{demoScan.medicine.form}</dd>
              </div>
              <div>
                <dt className="type-label text-text-secondary-strong">Demo scan date</dt>
                <dd className="type-body mt-1">
                  <time dateTime={demoScan.scannedAt}>
                    {formatDemoScanDate(demoScan.scannedAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt className="type-label text-text-secondary-strong">Identification status</dt>
                <dd className="type-body mt-1">{demoStatusLabel(demoScan.status)}</dd>
              </div>
            </dl>
          </Card>

          <Card className="border-accent bg-info-soft">
            <div className="flex gap-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-6 w-6 shrink-0 text-primary-dark"
              />
              <p className="type-body-sm text-text-primary">
                Always verify the name and expiry date on the physical packaging. If you are
                uncertain about a medicine, consult a qualified healthcare professional or
                pharmacist.
              </p>
            </div>
          </Card>
        </>
      ) : (
        <>
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="type-h1">Medicine details</h1>
              <Badge variant="warning">Coming in a later prompt</Badge>
            </div>
            <p className="type-body text-text-secondary-strong">
              Requested medicine id: <code className="font-semibold text-text-primary">{id}</code>
            </p>
          </header>

          <Card>
            <EmptyState
              icon={Pill}
              title="No medicine data yet"
              description="Details for a recognised medicine will appear here in a later prompt, sourced from verified data with clear attribution. Nothing is shown for this id yet, and no information is invented."
            />
          </Card>
        </>
      )}

      <Disclaimer />
    </div>
  );
}
