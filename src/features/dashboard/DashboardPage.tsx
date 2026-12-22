import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

import { appRoutes } from '../../app/routes';
import { Disclaimer } from '../../components/shared/Disclaimer';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';

export function DashboardPage() {
  const modules = appRoutes.filter((route) => route.path !== '/');

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <Badge>PROMPT 03 — Layout &amp; navigation</Badge>
        <h1 className="type-h1 sm:text-display">
          Scan medicine packaging.
          <span className="block text-primary-dark">Understand it clearly.</span>
        </h1>
        <p className="type-body max-w-2xl text-text-secondary-strong">
          MedAssist AR is a mobile-first educational prototype. In later phases it will use the
          smartphone camera, barcode scanning and OCR to recognise medicine packaging and display
          structured medication information through an augmented visual interface.
        </p>
      </header>

      <Disclaimer />

      <section aria-labelledby="modules-heading" className="space-y-3">
        <h2 id="modules-heading" className="type-h3">
          Application modules
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {modules.map((route) => (
            <Link key={route.path} to={route.path} className="group block rounded-xl">
              <Card interactive className="h-full">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                    <route.icon aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-5 w-5 text-border transition group-hover:translate-x-0.5 group-hover:text-primary-dark"
                  />
                </div>
                <h3 className="type-h3 mt-3">{route.label}</h3>
                <p className="type-body-sm mt-1 text-text-secondary-strong">{route.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
