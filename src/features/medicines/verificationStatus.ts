import type { VerificationStatus } from '../../types/medicine';

export const verificationStatusLabels: Record<VerificationStatus, string> = {
  verified: 'Verified',
  demo: 'Demo record',
  unverified: 'Unverified',
};

export function verificationStatusLabel(status: VerificationStatus): string {
  return verificationStatusLabels[status];
}
