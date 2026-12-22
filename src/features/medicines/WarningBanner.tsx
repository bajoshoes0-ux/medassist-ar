import { PackageCheck, TriangleAlert } from 'lucide-react';

import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Medicine } from '../../types/medicine';
import { cn } from '../../utils/cn';
import { formatVerificationDate } from './medicineRecordText';

/**
 * Verified warnings / storage presentation (PROMPT 09).
 *
 * Safety rule: items are listed ONLY when the record is
 * `verificationStatus === "verified"` AND the list is non-empty, and they
 * are attributed to the record's source. In every other case an explicit
 * uncertainty message is shown instead — absence in this record never
 * means the medicine has no warnings or storage requirements, and no
 * warning text is ever created by the app.
 */
export function WarningBanner({
  medicine,
  kind,
}: {
  medicine: Medicine;
  kind: 'warnings' | 'storage';
}) {
  const { t } = useLanguage();
  const isWarnings = kind === 'warnings';
  const title = isWarnings ? t('detail.verifiedWarnings') : t('detail.verifiedStorage');
  const items = isWarnings ? medicine.warnings : medicine.storageInstructions;
  const Icon = isWarnings ? TriangleAlert : PackageCheck;
  const showItems = medicine.verificationStatus === 'verified' && items.length > 0;
  const verifiedButEmpty = medicine.verificationStatus === 'verified' && items.length === 0;

  const missingMessage = isWarnings
    ? 'No verified warnings in this record. This does not mean the medicine has no warnings. Check the packaging leaflet and ask a pharmacist or healthcare professional.'
    : 'No verified storage instructions in this record. This does not mean the medicine has no storage requirements. Check the packaging leaflet and ask a pharmacist or healthcare professional.';

  const emptyVerifiedMessage = isWarnings
    ? 'No warnings are listed in the verified source for this record. This does not mean the medicine has no warnings. Check the packaging leaflet and ask a pharmacist or healthcare professional.'
    : 'No storage instructions are listed in the verified source for this record. This does not mean the medicine has no storage requirements. Check the packaging leaflet and ask a pharmacist or healthcare professional.';

  return (
    <section aria-labelledby={`medicine-${kind}-heading`} className="min-w-0 space-y-2">
      <h2 id={`medicine-${kind}-heading`} className="type-h2 flex items-center gap-2">
        <Icon
          aria-hidden="true"
          className={cn(
            'h-6 w-6 shrink-0',
            isWarnings ? 'text-warning-strong' : 'text-primary-dark',
          )}
        />
        {title}
      </h2>
      <Card
        className={cn(
          showItems && isWarnings && 'border-warning/50 bg-warning-soft',
          !showItems && 'border-warning/50 bg-warning-soft',
        )}
      >
        {showItems ? (
          <div className="space-y-3">
            <ul className="list-disc space-y-1.5 ps-5">
              {items.map((item) => (
                <li key={item} className="type-body-sm break-words">
                  {item}
                </li>
              ))}
            </ul>
            <p className="type-body-sm text-text-secondary-strong">
              From source: {medicine.sourceName}
              {medicine.lastVerifiedAt && formatVerificationDate(medicine.lastVerifiedAt)
                ? ` · last verified ${formatVerificationDate(medicine.lastVerifiedAt)}`
                : ''}
              {'. Always check the packaging leaflet for the full, current text.'}
            </p>
          </div>
        ) : (
          <p className="type-body-sm text-text-primary">
            {verifiedButEmpty ? emptyVerifiedMessage : missingMessage}
          </p>
        )}
      </Card>
    </section>
  );
}
