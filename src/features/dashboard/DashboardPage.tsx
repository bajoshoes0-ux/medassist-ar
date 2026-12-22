import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  BellRing,
  Box,
  Camera,
  CircleCheck,
  Pill,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';

import {
  demoStatusLabel,
  formatDemoScanDate,
  getDemoRecentScans,
  getDemoStats,
} from '../../data/demo/demoData';
import { Disclaimer } from '../../components/shared/Disclaimer';
import { useLanguage } from '../../i18n/LanguageContext';
import type { TranslationKey } from '../../i18n/translations';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';
import type { UserDataStats } from '../../services/userData/types';
import { DataModeBadge } from '../user/DataModeNotice';
import { useUserData } from '../user/UserDataContext';
import { ScannerIllustration } from './ScannerIllustration';

/* Link styled as a design-system button (navigation, not an action). */
const linkButtonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap transition';
const linkButtonPrimary =
  'bg-primary-dark text-surface shadow-card hover:bg-primary-darker active:bg-primary-darker';
const linkButtonSecondary =
  'border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary';

interface QuickAction {
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  path: string;
  icon: LucideIcon;
}

const quickActions: QuickAction[] = [
  {
    labelKey: 'quick.scan',
    descriptionKey: 'quick.scanDescription',
    path: '/scanner',
    icon: ScanLine,
  },
  {
    labelKey: 'nav.medicines',
    descriptionKey: 'quick.medicinesDescription',
    path: '/medicines',
    icon: Pill,
  },
  {
    labelKey: 'quick.ar',
    descriptionKey: 'quick.arDescription',
    path: '/ar',
    icon: Box,
  },
  {
    labelKey: 'nav.reminders',
    descriptionKey: 'quick.remindersDescription',
    path: '/reminders',
    icon: BellRing,
  },
];

function DemoDataBadge() {
  const { t } = useLanguage();
  return <Badge variant="warning">{t('dashboard.demonstrationData')}</Badge>;
}

export function DashboardPage() {
  const { t } = useLanguage();
  const { service: userDataService, mode: userDataMode } = useUserData();
  const [personalStats, setPersonalStats] = useState<UserDataStats | null>(null);
  useEffect(() => {
    let active = true;
    userDataService
      .getStats()
      .then((stats) => {
        if (active) setPersonalStats(stats);
      })
      .catch(() => {
        if (active) setPersonalStats(null);
      });
    return () => {
      active = false;
    };
  }, [userDataService]);
  const recentScans = getDemoRecentScans(4);
  const stats = getDemoStats();
  const personalStatItems = personalStats
    ? [
        { label: t('dashboard.totalScans'), value: personalStats.totalScans, icon: ScanLine },
        { label: t('dashboard.savedMedicines'), value: personalStats.savedMedicines, icon: Pill },
        {
          label: t('dashboard.activeReminders'),
          value: personalStats.activeReminders,
          icon: BellRing,
        },
      ]
    : [];

  const statItems = [
    { label: t('dashboard.totalScans'), value: stats.totalScans, icon: ScanLine },
    { label: t('dashboard.savedMedicines'), value: stats.savedMedicines, icon: Pill },
    { label: t('dashboard.activeReminders'), value: stats.activeReminders, icon: BellRing },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1 + 2 — Welcome and scanner hero */}
      <Card padding="lg" className="overflow-hidden">
        <div className="grid items-center gap-6 md:grid-cols-2 lg:gap-10">
          <div className="space-y-4">
            <Badge>{t('nav.educationalPrototype')}</Badge>
            <h1 className="type-h1 sm:text-display">{t('dashboard.welcome')}</h1>
            <p className="type-body max-w-xl text-text-secondary-strong">{t('dashboard.intro')}</p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/scanner"
                className={cn(linkButtonBase, linkButtonPrimary, 'min-h-12 px-6 text-body')}
              >
                <ScanLine aria-hidden="true" className="h-5 w-5" />
                {t('dashboard.scanMedicine')}
              </Link>
              <Link
                to="/medicines"
                className={cn(linkButtonBase, linkButtonSecondary, 'min-h-12 px-6 text-body')}
              >
                {t('dashboard.exploreMedicines')}
                <ArrowRight aria-hidden="true" className="h-5 w-5 rtl:-scale-x-100" />
              </Link>
            </div>
          </div>

          <section
            aria-labelledby="scanner-hero-heading"
            className="rounded-xl bg-surface-secondary p-4 sm:p-5"
          >
            <ScannerIllustration className="mx-auto w-full max-w-sm" />
            <h2 id="scanner-hero-heading" className="type-h3 mt-3 flex items-center gap-2">
              <Camera aria-hidden="true" className="h-5 w-5 text-primary-dark" />
              {t('dashboard.scanPackage')}
            </h2>
            <p className="type-body-sm mt-1 text-text-secondary-strong">
              {t('dashboard.scanPackageBody')}
            </p>
            <Link
              to="/scanner"
              className={cn(linkButtonBase, linkButtonPrimary, 'mt-4 w-full sm:w-auto')}
            >
              <ScanLine aria-hidden="true" className="h-5 w-5" />
              {t('dashboard.scanMedicineShort')}
            </Link>
          </section>
        </div>
      </Card>

      {/* 3 — Quick actions */}
      <section aria-labelledby="quick-actions-heading" className="space-y-3">
        <h2 id="quick-actions-heading" className="type-h2">
          {t('dashboard.quickActions')}
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.path} to={action.path} className="group block rounded-xl">
              <Card interactive className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                  <action.icon aria-hidden="true" className="h-6 w-6" />
                </span>
                <h3 className="type-h3 mt-3">{t(action.labelKey)}</h3>
                <p className="type-body-sm mt-1 text-text-secondary-strong">
                  {t(action.descriptionKey)}
                </p>
                <span className="type-body-sm mt-3 inline-flex items-center gap-1 font-semibold text-primary-dark">
                  {t('dashboard.open')}
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition group-hover:translate-x-0.5 rtl:-scale-x-100"
                  />
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        {/* 4 — Recent scans (demo) */}
        <section aria-labelledby="recent-scans-heading" className="space-y-3 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="recent-scans-heading" className="type-h2">
              {t('dashboard.recentScans')}
            </h2>
            <DemoDataBadge />
          </div>
          <p className="type-body-sm text-text-secondary-strong">
            {t('dashboard.recentScansBody')}
          </p>
          <ul className="space-y-3">
            {recentScans.map((scan) => (
              <li key={scan.id}>
                <Card padding="sm" className="sm:p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                      <Pill aria-hidden="true" className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1 basis-40">
                      <h3 className="type-h3">{scan.medicine.brandName}</h3>
                      <p className="type-body-sm text-text-secondary-strong">
                        {scan.medicine.genericName} · {scan.medicine.manufacturer} ·{' '}
                        {t('dashboard.scanned')}{' '}
                        <time dateTime={scan.scannedAt}>{formatDemoScanDate(scan.scannedAt)}</time>
                      </p>
                    </div>
                    <Badge
                      variant={scan.status === 'identified' ? 'success' : 'warning'}
                      icon={
                        scan.status === 'identified' ? (
                          <CircleCheck aria-hidden="true" className="h-3.5 w-3.5" />
                        ) : (
                          <TriangleAlert aria-hidden="true" className="h-3.5 w-3.5" />
                        )
                      }
                    >
                      {demoStatusLabel(scan.status)}
                    </Badge>
                    <Link
                      to={`/medicines/${scan.medicine.id}`}
                      aria-label={`${t('dashboard.openDetailsFor')} ${scan.medicine.brandName}`}
                      className={cn(linkButtonBase, linkButtonSecondary, 'px-4')}
                    >
                      {t('dashboard.details')}
                      <ArrowRight aria-hidden="true" className="h-4 w-4 rtl:-scale-x-100" />
                    </Link>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </section>

        {/* 5 — Safety information */}
        <section aria-labelledby="safety-heading" className="space-y-3">
          <h2 id="safety-heading" className="type-h2">
            {t('dashboard.staySafe')}
          </h2>
          <Card className="border-accent bg-info-soft">
            <div className="flex gap-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-6 w-6 shrink-0 text-primary-dark"
              />
              <div className="space-y-2">
                <h3 className="type-h3">{t('dashboard.verifyPackaging')}</h3>
                <p className="type-body-sm text-text-primary">{t('dashboard.safetyBody')}</p>
                <p className="type-body-sm text-text-primary">{t('dashboard.safetyBody2')}</p>
              </div>
            </div>
          </Card>
        </section>
      </div>

      {/* 6 — Statistics (demo) */}
      <section aria-labelledby="statistics-heading" className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="statistics-heading" className="type-h2">
            {t('dashboard.activity')}
          </h2>
          <DemoDataBadge />
        </div>
        <p className="type-body-sm text-text-secondary-strong">{t('dashboard.activityBody')}</p>
        <div className="grid grid-cols-3 gap-3">
          {statItems.map((stat) => (
            <Card key={stat.label} padding="sm" className="text-center sm:p-5">
              <stat.icon aria-hidden="true" className="mx-auto h-6 w-6 text-primary-dark" />
              <p className="type-display mt-2 text-primary-dark">{stat.value}</p>
              <h3 className="type-label mt-1 text-text-secondary-strong">{stat.label}</h3>
            </Card>
          ))}
        </div>
      </section>

      {/* 7 — Personal activity (private account data or local/demo data,
          always labelled and kept separate from the demonstration stats) */}
      <section aria-labelledby="personal-statistics-heading" className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="personal-statistics-heading" className="type-h2">
            {t('dashboard.personalActivity')}
          </h2>
          <DataModeBadge mode={userDataMode} />
        </div>
        <p className="type-body-sm text-text-secondary-strong">{t('dashboard.personalBody')}</p>
        <div className="grid grid-cols-3 gap-3">
          {personalStatItems.map((stat) => (
            <Card key={stat.label} padding="sm" className="text-center sm:p-5">
              <stat.icon aria-hidden="true" className="mx-auto h-6 w-6 text-primary-dark" />
              <p className="type-display mt-2 text-primary-dark">{stat.value}</p>
              <h3 className="type-label mt-1 text-text-secondary-strong">{stat.label}</h3>
            </Card>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/history" className={cn(linkButtonBase, linkButtonSecondary)}>
            {t('dashboard.viewHistory')}
          </Link>
          <Link to="/favorites" className={cn(linkButtonBase, linkButtonSecondary)}>
            {t('dashboard.viewFavorites')}
          </Link>
        </div>
      </section>

      <Disclaimer />
    </div>
  );
}
