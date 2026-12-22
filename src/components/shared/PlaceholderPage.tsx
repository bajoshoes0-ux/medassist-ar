import type { LucideIcon } from 'lucide-react';

import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Disclaimer } from './Disclaimer';

export interface PlaceholderPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  plannedFeatures: string[];
}

export function PlaceholderPage({
  title,
  description,
  icon: Icon,
  plannedFeatures,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-5">
      <header className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700 text-white">
            <Icon aria-hidden="true" className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <Badge>Coming in a later prompt</Badge>
          </div>
        </div>
        <p className="leading-relaxed text-slate-600">{description}</p>
      </header>

      <Card>
        <h2 className="mb-3 font-semibold">Planned for this module</h2>
        <ul className="list-disc space-y-2 pl-5 text-slate-600">
          {plannedFeatures.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-slate-500">
          This page is an honest placeholder from PROMPT 01 — the feature is not implemented yet.
        </p>
      </Card>

      <Disclaimer />
    </div>
  );
}
