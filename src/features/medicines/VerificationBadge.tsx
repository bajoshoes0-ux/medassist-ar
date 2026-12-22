import { Badge, type BadgeVariant } from '../../components/ui/Badge';
import type { VerificationStatus } from '../../types/medicine';
import { verificationStatusLabel } from './verificationStatus';

const variants: Record<VerificationStatus, BadgeVariant> = {
  verified: 'success',
  demo: 'warning',
  unverified: 'error',
};

/** Verification-status badge shown on every catalog card and detail page. */
export function VerificationBadge({ status }: { status: VerificationStatus }) {
  return <Badge variant={variants[status]}>{verificationStatusLabel(status)}</Badge>;
}
