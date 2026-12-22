import type { ReactNode } from 'react';
import { Barcode, FlaskConical, Info } from 'lucide-react';

import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Medicine } from '../../types/medicine';
import { NOT_AVAILABLE_IN_RECORD } from './medicineRecordText';

function FactField({
  label,
  children,
  note,
}: {
  label: string;
  children: ReactNode;
  note?: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="type-label text-text-secondary-strong">{label}</dt>
      <dd className="type-body mt-1 break-words">{children}</dd>
      {note ? <dd className="type-body-sm mt-0.5 text-text-secondary-strong">{note}</dd> : null}
    </div>
  );
}

function present(value: string | undefined): string {
  return value && value.trim() ? value : NOT_AVAILABLE_IN_RECORD;
}

/**
 * Key facts for one record (PROMPT 09): exactly what the record holds.
 * Missing fields say "Not available in this record" and are never
 * inferred. Strength is labelled as packaging strength — it is not an
 * instruction on how much to take.
 */
export function MedicineInfoCard({ medicine }: { medicine: Medicine }) {
  const { t } = useLanguage();
  const ingredients = medicine.activeIngredients.filter((item) => item.trim());

  return (
    <section aria-labelledby="medicine-key-facts-heading" className="min-w-0 space-y-2">
      <h2 id="medicine-key-facts-heading" className="type-h2 flex items-center gap-2">
        <Info aria-hidden="true" className="h-6 w-6 shrink-0 text-primary-dark" />
        {t('detail.keyFacts')}
      </h2>
      <Card>
        <dl className="grid gap-4 sm:grid-cols-2">
          <FactField label="Brand name">{present(medicine.brandName)}</FactField>
          <FactField label="Generic name">{present(medicine.genericName)}</FactField>
          <FactField label="Manufacturer">{present(medicine.manufacturer)}</FactField>
          <FactField label="Active ingredients">
            {ingredients.length > 0 ? ingredients.join(', ') : NOT_AVAILABLE_IN_RECORD}
          </FactField>
          <FactField label="Form">{present(medicine.form)}</FactField>
          <FactField
            label="Packaging strength"
            note="Strength printed on the packaging — not an instruction on how much to take."
          >
            {present(medicine.strength)}
          </FactField>
          <FactField label="Barcode">
            {medicine.barcode && medicine.barcode.trim() ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <Barcode aria-hidden="true" className="h-5 w-5 text-primary-dark" />
                <code className="font-semibold break-all">{medicine.barcode}</code>
                {medicine.verificationStatus === 'demo' ? (
                  <span className="text-text-secondary-strong">(demo barcode)</span>
                ) : null}
              </span>
            ) : (
              NOT_AVAILABLE_IN_RECORD
            )}
          </FactField>
        </dl>
      </Card>
    </section>
  );
}

/**
 * Active ingredients exactly as listed in the record (PROMPT 09), with an
 * honest empty state. The app never adds ingredients that are not in the
 * record.
 */
export function ActiveIngredientsCard({ medicine }: { medicine: Medicine }) {
  const { t } = useLanguage();
  const ingredients = medicine.activeIngredients.filter((item) => item.trim());

  return (
    <section aria-labelledby="medicine-ingredients-heading" className="min-w-0 space-y-2">
      <h2 id="medicine-ingredients-heading" className="type-h2 flex items-center gap-2">
        <FlaskConical aria-hidden="true" className="h-6 w-6 shrink-0 text-primary-dark" />
        {t('detail.activeIngredients')}
      </h2>
      <Card>
        {ingredients.length > 0 ? (
          <ul className="list-disc space-y-1.5 ps-5">
            {ingredients.map((ingredient) => (
              <li key={ingredient} className="type-body-sm break-words">
                {ingredient}
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-body-sm text-text-primary">
            No active ingredients are listed in this record. {NOT_AVAILABLE_IN_RECORD} — check the
            packaging leaflet and ask a pharmacist or healthcare professional.
          </p>
        )}
        <p className="type-body-sm mt-3 text-text-secondary-strong">
          Only ingredients listed in this record are shown. This list may be incomplete; the
          packaging leaflet is the reference.
        </p>
      </Card>
    </section>
  );
}
