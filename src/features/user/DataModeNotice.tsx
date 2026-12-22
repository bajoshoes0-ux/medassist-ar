/**
 * Data-separation labels (PROMPT 12): every personal-data surface states
 * whether it is private account data or local/demo data, and catalog
 * surfaces can label public reference vs demonstration data.
 */
import { HardDrive, Lock, Globe } from 'lucide-react';

import { Badge } from '../../components/ui/Badge';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DataMode } from '../../services/userData/types';

export function DataModeBadge({ mode }: { mode: DataMode }) {
  const { t } = useLanguage();
  return mode === 'supabase' ? (
    <Badge variant="success" icon={<Lock aria-hidden="true" className="h-3.5 w-3.5" />}>
      {t('data.privateBadge')}
    </Badge>
  ) : (
    <Badge variant="warning" icon={<HardDrive aria-hidden="true" className="h-3.5 w-3.5" />}>
      {t('data.localBadge')}
    </Badge>
  );
}

export function PublicDataBadge() {
  const { t } = useLanguage();
  return (
    <Badge variant="info" icon={<Globe aria-hidden="true" className="h-3.5 w-3.5" />}>
      {t('data.publicBadge')}
    </Badge>
  );
}

export function DataModeNotice({ mode }: { mode: DataMode }) {
  const { t } = useLanguage();
  return (
    <p className="type-body-sm text-text-secondary-strong">
      {mode === 'supabase' ? t('data.privateNotice') : t('data.localNotice')}
    </p>
  );
}
