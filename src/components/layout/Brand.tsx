import { Link } from 'react-router';
import { HeartPulse } from 'lucide-react';

import { useLanguage } from '../../i18n/LanguageContext';
import { env } from '../../services/env';
import { cn } from '../../utils/cn';

export interface BrandProps {
  /** Show the "Educational prototype" caption under the name. */
  withCaption?: boolean;
  className?: string;
}

/** Brand logo mark + application name, linking back to the dashboard. */
export function Brand({ withCaption = true, className }: BrandProps) {
  const { t } = useLanguage();
  return (
    <Link
      to="/"
      aria-label={`${env.appName} ${t('nav.home')}`}
      className={cn('inline-flex min-h-11 items-center gap-2 rounded-lg sm:gap-3', className)}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-dark text-surface shadow-card">
        <HeartPulse aria-hidden="true" className="h-6 w-6" />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-body-sm leading-tight sm:text-body font-bold">
          {env.appName}
        </span>
        {withCaption ? (
          <span className="block text-caption text-text-secondary-strong">
            {t('nav.educationalPrototype')}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
