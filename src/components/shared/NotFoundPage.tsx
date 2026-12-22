import { Link } from 'react-router';
import { Compass } from 'lucide-react';

import { useLanguage } from '../../i18n/LanguageContext';
import { Card } from '../ui/Card';

export function NotFoundPage() {
  const { t } = useLanguage();
  return (
    <Card className="space-y-4 text-center">
      <Compass aria-hidden="true" className="mx-auto h-10 w-10 text-primary-dark" />
      <h1 className="type-h1">{t('notFound.title')}</h1>
      <p className="type-body text-text-secondary-strong">{t('notFound.body')}</p>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-full bg-primary-dark px-5 font-semibold text-surface shadow-card transition hover:bg-primary-darker"
      >
        {t('notFound.back')}
      </Link>
    </Card>
  );
}
