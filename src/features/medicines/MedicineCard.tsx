import { Link } from 'react-router';
import { ArrowRight, Pill } from 'lucide-react';

import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import type { Medicine } from '../../types/medicine';
import { FavoriteButton } from '../user/FavoriteButton';
import { VerificationBadge } from './VerificationBadge';

/** One medicine in the catalog grid. Demo records are always labelled. */
export function MedicineCard({ medicine }: { medicine: Medicine }) {
  const formAndStrength = medicine.strength
    ? `${medicine.form} · ${medicine.strength}`
    : medicine.form;

  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
          <Pill aria-hidden="true" className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="type-h3 break-words">{medicine.brandName}</h2>
          <p className="type-body-sm text-text-secondary-strong">{medicine.genericName}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {medicine.verificationStatus === 'demo' ? <Badge variant="warning">Demo</Badge> : null}
        <VerificationBadge status={medicine.verificationStatus} />
      </div>

      <dl className="mt-4 space-y-2">
        <div>
          <dt className="type-label text-text-secondary-strong">Manufacturer</dt>
          <dd className="type-body-sm mt-0.5">{medicine.manufacturer}</dd>
        </div>
        <div>
          <dt className="type-label text-text-secondary-strong">Form</dt>
          <dd className="type-body-sm mt-0.5">{formAndStrength}</dd>
        </div>
        <div>
          <dt className="type-label text-text-secondary-strong">Active ingredients</dt>
          <dd className="type-body-sm mt-0.5">{medicine.activeIngredients.join(', ')}</dd>
        </div>
      </dl>

      <Link
        to={`/medicines/${medicine.id}`}
        aria-label={`View details for ${medicine.brandName}`}
        className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full border border-border bg-surface px-4 text-body-sm font-semibold whitespace-nowrap text-text-primary shadow-card transition hover:border-accent hover:bg-surface-secondary"
      >
        View details
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
      <div className="mt-3">
        <FavoriteButton medicine={medicine} />
      </div>
    </Card>
  );
}
