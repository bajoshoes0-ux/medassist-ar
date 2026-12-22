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
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { cn } from '../../utils/cn';
import { ScannerIllustration } from './ScannerIllustration';

/* Link styled as a design-system button (navigation, not an action). */
const linkButtonBase =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-body-sm font-semibold whitespace-nowrap transition';
const linkButtonPrimary =
  'bg-primary-dark text-surface shadow-card hover:bg-primary-darker active:bg-primary-darker';
const linkButtonSecondary =
  'border border-border bg-surface text-text-primary shadow-card hover:border-accent hover:bg-surface-secondary';

interface QuickAction {
  label: string;
  description: string;
  path: string;
  icon: LucideIcon;
}

const quickActions: QuickAction[] = [
  {
    label: 'Scan Medicine',
    description: 'Use the camera to recognise packaging.',
    path: '/scanner',
    icon: ScanLine,
  },
  {
    label: 'My Medicines',
    description: 'See structured medicine information.',
    path: '/medicines',
    icon: Pill,
  },
  {
    label: 'AR Guide',
    description: 'Explore the augmented visual guide.',
    path: '/ar',
    icon: Box,
  },
  {
    label: 'Reminders',
    description: 'Plan personal medication reminders.',
    path: '/reminders',
    icon: BellRing,
  },
];

function DemoDataBadge() {
  return <Badge variant="warning">Demonstration data</Badge>;
}

export function DashboardPage() {
  const recentScans = getDemoRecentScans(4);
  const stats = getDemoStats();

  const statItems = [
    { label: 'Total scans', value: stats.totalScans, icon: ScanLine },
    { label: 'Saved medicines', value: stats.savedMedicines, icon: Pill },
    { label: 'Active reminders', value: stats.activeReminders, icon: BellRing },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 1 + 2 — Welcome and scanner hero */}
      <Card padding="lg" className="overflow-hidden">
        <div className="grid items-center gap-6 md:grid-cols-2 lg:gap-10">
          <div className="space-y-4">
            <Badge>Educational prototype</Badge>
            <h1 className="type-h1 sm:text-display">Welcome to MedAssist AR</h1>
            <p className="type-body max-w-xl text-text-secondary-strong">
              Scan medicine packaging with your smartphone camera and explore clear, structured
              medication information through an augmented visual interface.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/scanner"
                className={cn(linkButtonBase, linkButtonPrimary, 'min-h-12 px-6 text-body')}
              >
                <ScanLine aria-hidden="true" className="h-5 w-5" />
                Scan a Medicine
              </Link>
              <Link
                to="/medicines"
                className={cn(linkButtonBase, linkButtonSecondary, 'min-h-12 px-6 text-body')}
              >
                Explore Medicines
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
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
              Scan a medicine package
            </h2>
            <p className="type-body-sm mt-1 text-text-secondary-strong">
              Point the camera at the box so the barcode and printed name can be recognised, then
              review the structured information before saving it.
            </p>
            <Link
              to="/scanner"
              className={cn(linkButtonBase, linkButtonPrimary, 'mt-4 w-full sm:w-auto')}
            >
              <ScanLine aria-hidden="true" className="h-5 w-5" />
              Scan medicine
            </Link>
          </section>
        </div>
      </Card>

      {/* 3 — Quick actions */}
      <section aria-labelledby="quick-actions-heading" className="space-y-3">
        <h2 id="quick-actions-heading" className="type-h2">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {quickActions.map((action) => (
            <Link key={action.path} to={action.path} className="group block rounded-xl">
              <Card interactive className="h-full">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                  <action.icon aria-hidden="true" className="h-6 w-6" />
                </span>
                <h3 className="type-h3 mt-3">{action.label}</h3>
                <p className="type-body-sm mt-1 text-text-secondary-strong">{action.description}</p>
                <span className="type-body-sm mt-3 inline-flex items-center gap-1 font-semibold text-primary-dark">
                  Open
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition group-hover:translate-x-0.5"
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
              Recent scans
            </h2>
            <DemoDataBadge />
          </div>
          <p className="type-body-sm text-text-secondary-strong">
            Example scans shown for demonstration. These are not your scans — real scan history is
            not connected yet.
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
                        {scan.medicine.genericName} · {scan.medicine.manufacturer} · Scanned{' '}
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
                      aria-label={`Open details for ${scan.medicine.brandName}`}
                      className={cn(linkButtonBase, linkButtonSecondary, 'px-4')}
                    >
                      Details
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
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
            Stay safe
          </h2>
          <Card className="border-accent bg-info-soft">
            <div className="flex gap-3">
              <ShieldCheck
                aria-hidden="true"
                className="mt-0.5 h-6 w-6 shrink-0 text-primary-dark"
              />
              <div className="space-y-2">
                <h3 className="type-h3">Always verify the packaging</h3>
                <p className="type-body-sm text-text-primary">
                  Check the medicine name and expiry date printed on the physical box, and compare
                  them with what the app shows. If anything is unclear or does not match, consult a
                  qualified healthcare professional or pharmacist before using the medicine.
                </p>
                <p className="type-body-sm text-text-primary">
                  MedAssist AR is an educational information tool. It does not diagnose conditions
                  or prescribe medication.
                </p>
              </div>
            </div>
          </Card>
        </section>
      </div>

      {/* 6 — Statistics (demo) */}
      <section aria-labelledby="statistics-heading" className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="statistics-heading" className="type-h2">
            Your activity
          </h2>
          <DemoDataBadge />
        </div>
        <p className="type-body-sm text-text-secondary-strong">
          Demonstration statistics calculated from the example data above. Real user data is not
          connected yet.
        </p>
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

      <Disclaimer />
    </div>
  );
}
