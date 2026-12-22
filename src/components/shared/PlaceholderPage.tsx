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
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary-dark text-surface shadow-card">
            <Icon aria-hidden="true" className="h-6 w-6" />
          </span>
          <div>
            <h1 className="type-h1">{title}</h1>
            <Badge variant="warning">Coming in a later prompt</Badge>
          </div>
        </div>
        <p className="type-body text-text-secondary-strong">{description}</p>
      </header>

      <Card>
        <h2 className="type-h3 mb-3">Planned for this module</h2>
        <ul className="type-body-sm list-disc space-y-2 ps-5 text-text-secondary-strong">
          {plannedFeatures.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
        <p className="type-caption mt-4">
          This page is an honest placeholder — the feature is not implemented yet.
        </p>
      </Card>

      <Disclaimer />
    </div>
  );
}
