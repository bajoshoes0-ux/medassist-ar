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
        <Badge>PROMPT 01 — Project architecture</Badge>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Scan medicine packaging.
          <span className="block text-teal-700">Understand it clearly.</span>
        </h1>
        <p className="max-w-2xl leading-relaxed text-slate-600">
          MedAssist AR is a mobile-first educational prototype. In later phases it will use the
          smartphone camera, barcode scanning and OCR to recognise medicine packaging and display
          structured medication information through an augmented visual interface.
        </p>
      </header>

      <Disclaimer />

      <section aria-labelledby="modules-heading" className="space-y-3">
        <h2 id="modules-heading" className="text-lg font-semibold">
          Application modules
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {modules.map((route) => (
            <Link key={route.path} to={route.path} className="group block">
              <Card className="h-full transition group-hover:border-teal-300 group-hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                    <route.icon aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="h-5 w-5 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-700"
                  />
                </div>
                <h3 className="mt-3 font-semibold">{route.label}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{route.description}</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
