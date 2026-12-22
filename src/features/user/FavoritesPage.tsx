import { Link } from 'react-router';
import { Heart, Pill } from 'lucide-react';

import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useLanguage } from '../../i18n/LanguageContext';
import { DataModeBadge, DataModeNotice } from './DataModeNotice';
import { useUserData } from './UserDataContext';

const linkClass =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-body-sm font-semibold whitespace-nowrap text-text-primary shadow-card transition hover:border-accent hover:bg-surface-secondary';

export function FavoritesPage() {
  const { t } = useLanguage();
  const { favorites, favoritesLoading, mode, toggleFavorite } = useUserData();

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="type-h1">{t('favorites.title')}</h1>
          <DataModeBadge mode={mode} />
        </div>
        <p className="type-body text-text-secondary-strong">{t('favorites.intro')}</p>
        <DataModeNotice mode={mode} />
      </header>

      {favoritesLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : favorites.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={t('favorites.empty')}
          description={t('favorites.emptyBody')}
          action={
            <Link to="/medicines" className={linkClass}>
              {t('favorites.browse')}
            </Link>
          }
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {favorites.map((favorite) => (
            <li key={favorite.medicineKey}>
              <Card padding="sm" className="sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                    <Pill aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="type-h3 break-words">{favorite.medicineLabel}</h2>
                    {favorite.medicineKey.startsWith('demo-') ? (
                      <p className="type-caption">{t('detail.demonstrationData')}</p>
                    ) : null}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link to={`/medicines/${favorite.medicineKey}`} className={linkClass}>
                    {t('dashboard.details')}
                  </Link>
                  <button
                    type="button"
                    aria-label={`${t('favorites.remove')}: ${favorite.medicineLabel}`}
                    onClick={() =>
                      void toggleFavorite(favorite.medicineKey, favorite.medicineLabel)
                    }
                    className={linkClass}
                  >
                    {t('favorites.remove')}
                  </button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
