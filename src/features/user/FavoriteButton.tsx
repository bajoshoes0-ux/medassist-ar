import { useState } from 'react';
import { Heart } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Medicine } from '../../types/medicine';
import { useUserData } from './UserDataContext';

/** Save/unsave a catalog medicine (works in local and Supabase modes). */
export function FavoriteButton({ medicine }: { medicine: Medicine }) {
  const { t } = useLanguage();
  const { isFavorite, toggleFavorite } = useUserData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saved = isFavorite(medicine.id);

  async function handleToggle() {
    setBusy(true);
    setError(null);
    try {
      await toggleFavorite(medicine.id, medicine.brandName);
    } catch {
      setError('Could not update favorites. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        variant={saved ? 'primary' : 'secondary'}
        loading={busy}
        aria-pressed={saved}
        aria-label={`${saved ? t('favorites.remove') : t('favorites.save')}: ${medicine.brandName}`}
        icon={
          <Heart aria-hidden="true" className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
        }
        onClick={() => void handleToggle()}
      >
        {saved ? t('favorites.saved') : t('favorites.save')}
      </Button>
      {error ? (
        <span role="alert" className="text-body-sm font-medium text-error-strong">
          {error}
        </span>
      ) : null}
    </span>
  );
}
