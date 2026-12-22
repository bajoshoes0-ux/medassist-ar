import { CircleHelp, FlaskConical, ShieldCheck } from 'lucide-react';

import { Badge, type BadgeVariant } from '../../components/ui/Badge';
import type { VerificationStatus } from '../../types/medicine';
import { verificationStatusLabel, verificationStatusMeaning } from './verificationStatus';

const variants: Record<VerificationStatus, BadgeVariant> = {
  verified: 'success',
  demo: 'warning',
  unverified: 'error',
};

const icons: Record<VerificationStatus, typeof ShieldCheck> = {
  verified: ShieldCheck,
  demo: FlaskConical,
  unverified: CircleHelp,
};

/**
 * Verification-status badge shown on every catalog card and detail page.
 * Icon + text label, so colour is never the sole indicator. With
 * `showMeaning`, the plain-language meaning of the status is rendered
 * under the badge (used on the medicine detail page, PROMPT 09).
 */
export function VerificationBadge({
  status,
  showMeaning = false,
}: {
  status: VerificationStatus;
  showMeaning?: boolean;
}) {
  const Icon = icons[status];
  const badge = (
    <Badge variant={variants[status]} icon={<Icon aria-hidden="true" className="h-3.5 w-3.5" />}>
      {verificationStatusLabel(status)}
    </Badge>
  );
  if (!showMeaning) return badge;
  return (
    <div className="space-y-1.5">
      {badge}
      <p className="type-body-sm max-w-prose text-text-secondary-strong">
        {verificationStatusMeaning(status)}
      </p>
    </div>
  );
}
