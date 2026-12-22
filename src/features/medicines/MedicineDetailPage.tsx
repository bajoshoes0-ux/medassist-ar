import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  Box,
  CircleCheck,
  Layers,
  Pill,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';

import {
  demoStatusLabel,
  formatDemoScanDate,
  getDemoScanByMedicineId,
} from '../../data/demo/demoData';
import { Disclaimer } from '../../components/shared/Disclaimer';
import { useLanguage } from '../../i18n/LanguageContext';
import { FavoriteButton } from '../user/FavoriteButton';
import { VoiceControls } from '../voice/VoiceControls';
import { ImmersiveMedicineCards } from '../immersive';
import { buildMedicineSpeech, buildWarningsSpeech } from '../voice/spokenText';
import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { medicineService, type MedicineService } from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { ActiveIngredientsCard, MedicineInfoCard } from './MedicineInfoCard';
import { ExpandableSection } from './ExpandableSection';
import { SourceLabel } from './SourceLabel';
import { VerificationBadge } from './VerificationBadge';
import { verificationStatusMeaning } from './verificationStatus';
import { WarningBanner } from './WarningBanner';

type DetailState =
  | { key: string; status: 'error' }
  | { key: string; status: 'unknown' }
  | { key: string; status: 'ready'; medicine: Medicine };

const actionLinkClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap shadow-card transition';
const primaryActionClass = `${actionLinkClass} bg-primary-dark text-surface hover:bg-primary-darker`;
const secondaryActionClass = `${actionLinkClass} border border-border bg-surface text-text-primary hover:border-accent hover:bg-surface-secondary`;

/**
 * General safety guidance, always visible (never collapsed): PROMPT 09.
 * It gives no dosage, start/stop or diagnosis advice and never claims a
 * medicine is safe for a particular person.
 */
function SafetyGuidance() {
  const { t } = useLanguage();
  const items = [
    t('detail.safety1'),
    t('detail.safety2'),
    t('detail.safety3'),
    t('detail.safety4'),
    t('detail.safety5'),
  ];
  return (
    <section aria-labelledby="medicine-safety-heading" className="space-y-2">
      <h2 id="medicine-safety-heading" className="type-h2 flex items-center gap-2">
        <ShieldCheck aria-hidden="true" className="h-6 w-6 shrink-0 text-primary-dark" />
        {t('detail.safetyGuidance')}
      </h2>
      <Card className="border-accent bg-info-soft">
        <ul className="list-disc space-y-1.5 ps-5">
          {items.map((item) => (
            <li key={item} className="type-body-sm">
              {item}
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}

function MedicineDetails({ medicine }: { medicine: Medicine }) {
  const { language, t } = useLanguage();
  const [immersiveOpen, setImmersiveOpen] = useState(false);
  const demoScan = getDemoScanByMedicineId(medicine.id);
  const isDemo = medicine.verificationStatus === 'demo';

  return (
    <>
      <header className="space-y-4">
        <div className="space-y-2">
          <p className="type-overline">{t('detail.medicineInformation')}</p>
          <h1 className="type-display break-words">{medicine.brandName}</h1>
          <p className="type-body text-text-secondary-strong">
            <span className="font-semibold text-text-primary">{t('detail.genericName')}:</span>{' '}
            {medicine.genericName}
          </p>
          <p className="type-body text-text-secondary-strong">
            <span className="font-semibold text-text-primary">{t('detail.manufacturer')}:</span>{' '}
            {medicine.manufacturer}
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            {isDemo ? <Badge variant="warning">{t('detail.demonstrationData')}</Badge> : null}
            <VerificationBadge status={medicine.verificationStatus} />
          </div>
          <p className="type-body-sm max-w-prose text-text-secondary-strong">
            {verificationStatusMeaning(medicine.verificationStatus)}
          </p>
        </div>

        {isDemo ? (
          <Alert variant="warning" title={t('detail.demonstrationRecord')}>
            <p>
              This is a fictitious record for demonstration — not a real product, not medical
              information. Do not use it to make decisions about any real medicine.
            </p>
          </Alert>
        ) : null}

        {medicine.description ? (
          <p className="type-body max-w-prose">{medicine.description}</p>
        ) : null}

        <nav aria-label="Medicine actions" className="flex flex-wrap gap-3">
          <Link to="/medicines" className={secondaryActionClass}>
            <ArrowLeft aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
            {t('detail.backToCatalog')}
          </Link>
          <Link to="/scanner" className={secondaryActionClass}>
            <ScanLine aria-hidden="true" className="h-4 w-4" />
            {t('detail.scanAnother')}
          </Link>
          <Link
            to={`/ar?medicine=${encodeURIComponent(medicine.id)}`}
            className={primaryActionClass}
          >
            <Box aria-hidden="true" className="h-4 w-4" />
            {t('detail.viewInAr')}
          </Link>
          <Button
            variant="secondary"
            icon={<Layers aria-hidden="true" className="h-4 w-4" />}
            onClick={() => setImmersiveOpen(true)}
          >
            {t('external.immersive')}
          </Button>
          <FavoriteButton medicine={medicine} />
        </nav>
        {immersiveOpen ? (
          <ImmersiveMedicineCards
            medicine={{
              brandName: medicine.brandName,
              genericName: medicine.genericName || undefined,
              manufacturer: medicine.manufacturer || undefined,
              form: medicine.form || undefined,
              strength: medicine.strength,
              activeIngredients: medicine.activeIngredients,
              barcode: medicine.barcode,
              sourceName: medicine.sourceName,
              sourceUrl: medicine.sourceUrl,
              verificationStatus: medicine.verificationStatus,
              description: medicine.description,
            }}
            onClose={() => setImmersiveOpen(false)}
          />
        ) : null}
        <p className="type-body-sm text-text-secondary-strong">
          “View in AR” opens the AR experience with this record selected. The overlays show this
          record only — the camera there does not identify packaging.
        </p>
      </header>

      <VoiceControls
        actions={[
          {
            id: 'read-info',
            label: t('voice.readInfo'),
            buildText: () => buildMedicineSpeech(medicine, language),
          },
          {
            id: 'read-warnings',
            label: t('voice.readWarnings'),
            buildText: () => buildWarningsSpeech(medicine, language),
          },
        ]}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <MedicineInfoCard medicine={medicine} />
        <ActiveIngredientsCard medicine={medicine} />
        <WarningBanner medicine={medicine} kind="warnings" />
        <WarningBanner medicine={medicine} kind="storage" />
      </div>

      <section aria-labelledby="medicine-source-heading" className="space-y-2">
        <h2 id="medicine-source-heading" className="type-h2">
          {t('detail.sourceVerification')}
        </h2>
        <Card>
          <SourceLabel medicine={medicine} />
        </Card>
      </section>

      <SafetyGuidance />

      <ExpandableSection
        title="How to read this page"
        description="What “verified”, missing fields and packaging strength mean."
      >
        <ul className="list-disc space-y-1.5 ps-5">
          <li className="type-body-sm">
            “Verified” means this record was checked against the source named above. It does not
            mean the medicine is safe or right for you, and it is not a recommendation.
          </li>
          <li className="type-body-sm">
            “Not available in this record” means the record does not contain that detail. The app
            never guesses or fills in missing medicine information.
          </li>
          <li className="type-body-sm">
            Packaging strength is the strength printed on the packaging. It is not an instruction on
            how much to take.
          </li>
          <li className="type-body-sm">
            Warnings and storage instructions are only listed when they come from a verified source.
            If they are not listed here, that does not mean there are none — check the packaging
            leaflet.
          </li>
          <li className="type-body-sm">
            If this page and your physical packaging disagree, trust the packaging and ask a
            pharmacist or healthcare professional.
          </li>
        </ul>
      </ExpandableSection>

      <ExpandableSection
        title="Record metadata"
        description="Technical details about this catalog record."
      >
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="type-label text-text-secondary-strong">Record id</dt>
            <dd className="type-body-sm mt-1 break-all">
              <code>{medicine.id}</code>
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="type-label text-text-secondary-strong">Saved in My Medicines</dt>
            <dd className="type-body-sm mt-1">{medicine.saved ? 'Yes' : 'No'}</dd>
          </div>
          {demoScan ? (
            <>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Demo scan status</dt>
                <dd className="mt-1.5">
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
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label text-text-secondary-strong">Demo scan date</dt>
                <dd className="type-body-sm mt-1">
                  <time dateTime={demoScan.scannedAt}>
                    {formatDemoScanDate(demoScan.scannedAt)}
                  </time>
                </dd>
              </div>
            </>
          ) : null}
        </dl>
      </ExpandableSection>
    </>
  );
}

/**
 * /medicines/:id — verified medicine information & safety details
 * (PROMPT 09, rebuilt from the PROMPT 05 structured detail).
 *
 * Data comes through the `MedicineService` abstraction. Unknown ids get a
 * clear unknown-product state; nothing is invented for them. Warnings and
 * storage text are shown only for verified records with sourced items;
 * demo/unverified records show explicit uncertainty instead.
 */
export function MedicineDetailPage({ service = medicineService }: { service?: MedicineService }) {
  const { t } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<DetailState | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  // Loading is derived: until the effect resolves for the current
  // id/reload key, there is no matching result to show.
  const requestKey = `${id ?? ''}|${reloadCount}`;
  const state: DetailState | { status: 'loading' } = !id
    ? { key: requestKey, status: 'unknown' }
    : result && result.key === requestKey
      ? result
      : { status: 'loading' };

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    service
      .getMedicineById(id)
      .then((medicine) => {
        if (cancelled) return;
        setResult(
          medicine
            ? { key: requestKey, status: 'ready', medicine }
            : { key: requestKey, status: 'unknown' },
        );
      })
      .catch(() => {
        if (!cancelled) setResult({ key: requestKey, status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [service, id, requestKey]);

  return (
    <div className="space-y-5">
      <Link
        to="/medicines"
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-body-sm font-semibold text-primary-dark transition hover:bg-surface-secondary"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5 rtl:-scale-x-100" />
        {t('detail.backToMedicines')}
      </Link>

      {state.status === 'loading' ? (
        <>
          <h1 className="type-h1">{t('route.medicineDetails')}</h1>
          <div aria-busy="true" className="space-y-4">
            <p role="status" className="type-body-sm text-text-secondary-strong">
              Loading medicine…
            </p>
            <Card aria-hidden="true">
              <div className="space-y-3">
                <Skeleton variant="text" className="w-1/2" />
                <Skeleton variant="text" className="w-2/3" />
                <Skeleton variant="text" className="w-1/3" />
              </div>
            </Card>
          </div>
        </>
      ) : null}

      {state.status === 'error' ? (
        <>
          <h1 className="type-h1">{t('route.medicineDetails')}</h1>
          <Alert variant="error" title="Could not load this medicine">
            <p>
              Something went wrong while loading the record. Nothing is shown rather than guessing.
            </p>
            <Button
              variant="secondary"
              className="mt-3"
              onClick={() => setReloadCount((count) => count + 1)}
            >
              {t('common.retry')}
            </Button>
          </Alert>
        </>
      ) : null}

      {state.status === 'unknown' ? (
        <>
          <header className="space-y-3">
            <h1 className="type-h1">{t('route.medicineDetails')}</h1>
            <p className="type-body text-text-secondary-strong">
              Requested medicine id:{' '}
              <code className="font-semibold break-all text-text-primary">{id}</code>
            </p>
          </header>
          <EmptyState
            icon={Pill}
            title="Unknown medicine"
            description="No medicine data exists for this id in the catalog, and no information is invented for it. Browse the catalog, or scan the packaging."
            action={
              <div className="flex flex-wrap justify-center gap-3">
                <Link to="/medicines" className={primaryActionClass}>
                  {t('detail.backToCatalog')}
                </Link>
                <Link to="/scanner" className={secondaryActionClass}>
                  <ScanLine aria-hidden="true" className="h-4 w-4" />
                  Scan a medicine
                </Link>
              </div>
            }
          />
        </>
      ) : null}

      {state.status === 'ready' ? <MedicineDetails medicine={state.medicine} /> : null}

      <Disclaimer />
    </div>
  );
}
