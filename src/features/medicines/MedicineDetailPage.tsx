import { Link, useParams } from 'react-router';
import { ArrowLeft, Pill } from 'lucide-react';

import { Disclaimer } from '../../components/shared/Disclaimer';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

/**
 * Placeholder for /medicines/:id. Reads the id safely and is honest that
 * no medicine data exists yet — nothing is invented for this id.
 */
export function MedicineDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="space-y-5">
      <Link
        to="/medicines"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-body-sm font-semibold text-primary-dark transition hover:bg-surface-secondary"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Back to My Medicines
      </Link>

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

      <Disclaimer />
    </div>
  );
}
