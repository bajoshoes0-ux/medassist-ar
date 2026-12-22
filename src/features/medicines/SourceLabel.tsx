import { CalendarCheck, ExternalLink, Landmark } from 'lucide-react';

import type { Medicine } from '../../types/medicine';
import { VerificationBadge } from './VerificationBadge';
import {
  formatVerificationDate,
  NOT_AVAILABLE_IN_RECORD,
  NO_VERIFICATION_DATE,
} from './medicineRecordText';
import { verificationStatusMeaning } from './verificationStatus';

/** Only http(s) source links are rendered as links. */
function safeSourceUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * Source & verification attribution for one record (PROMPT 09).
 *
 * Everything shown comes from the record itself: source name, source link
 * (only when present and http(s)), verification status with its
 * plain-language meaning, and the last-verified date — or an explicit
 * "Not verified / no verification date". Nothing is inferred.
 */
export function SourceLabel({ medicine }: { medicine: Medicine }) {
  const sourceUrl = safeSourceUrl(medicine.sourceUrl);
  const verifiedDate = medicine.lastVerifiedAt
    ? formatVerificationDate(medicine.lastVerifiedAt)
    : null;

  return (
    <div className="space-y-4">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="type-label flex items-center gap-2 text-text-secondary-strong">
            <Landmark aria-hidden="true" className="h-4 w-4 text-primary-dark" />
            Source of this record
          </dt>
          <dd className="type-body mt-1 break-words">
            {medicine.sourceName.trim() ? medicine.sourceName : NOT_AVAILABLE_IN_RECORD}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="type-label flex items-center gap-2 text-text-secondary-strong">
            <CalendarCheck aria-hidden="true" className="h-4 w-4 text-primary-dark" />
            Last verified
          </dt>
          <dd className="type-body mt-1 break-words">
            {verifiedDate && medicine.lastVerifiedAt ? (
              <time dateTime={medicine.lastVerifiedAt}>{verifiedDate}</time>
            ) : (
              NO_VERIFICATION_DATE
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="type-label text-text-secondary-strong">Source link</dt>
          <dd className="type-body mt-1 break-words">
            {sourceUrl ? (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-dark underline"
              >
                View source
                <ExternalLink aria-hidden="true" className="h-4 w-4" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              NOT_AVAILABLE_IN_RECORD
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="type-label text-text-secondary-strong">Verification status</dt>
          <dd className="mt-1.5">
            <VerificationBadge status={medicine.verificationStatus} />
          </dd>
        </div>
      </dl>
      <p className="type-body-sm text-text-secondary-strong">
        {verificationStatusMeaning(medicine.verificationStatus)}
      </p>
    </div>
  );
}
