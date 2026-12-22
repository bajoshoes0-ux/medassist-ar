import type { VerificationStatus } from '../../types/medicine';

export const verificationStatusLabels: Record<VerificationStatus, string> = {
  verified: 'Verified',
  demo: 'Demo record',
  unverified: 'Unverified',
};

/**
 * Plain-language meaning of each status (PROMPT 09). Shown next to the
 * badge so colour is never the only indicator, and so "verified" is never
 * mistaken for "safe or right for you".
 */
export const verificationStatusMeanings: Record<VerificationStatus, string> = {
  verified:
    'This record was checked against the source named on this page. That does not mean the medicine is safe or right for you.',
  demo: 'This is a fictitious demonstration record. It is not a real product and must not be used as medical information.',
  unverified:
    'This record has not been checked against a verified source, so treat its details as uncertain.',
};

export function verificationStatusLabel(status: VerificationStatus): string {
  return verificationStatusLabels[status];
}

export function verificationStatusMeaning(status: VerificationStatus): string {
  return verificationStatusMeanings[status];
}
