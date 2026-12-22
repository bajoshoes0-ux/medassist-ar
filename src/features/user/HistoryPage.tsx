import { useCallback, useEffect, useState } from 'react';
import { History, ScanLine, Trash2 } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import { useLanguage } from '../../i18n/LanguageContext';
import type { ScanHistoryEntry } from '../../services/userData/types';
import { DataModeBadge, DataModeNotice } from './DataModeNotice';
import { useUserData } from './UserDataContext';

const scanTypeLabel = { barcode: 'Barcode', ocr: 'OCR text', manual: 'Manual entry' } as const;
const statusLabel = {
  matched: 'Matched',
  multiple_matches: 'Multiple matches',
  uncertain: 'Uncertain',
  not_found: 'Not found',
} as const;

export function HistoryPage() {
  const { t, language } = useLanguage();
  const { service, mode } = useUserData();
  const [entries, setEntries] = useState<ScanHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const load = useCallback(async () => {
    try {
      setEntries(await service.listScanHistory());
    } catch {
      setError('Could not load your scan history. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    service
      .listScanHistory()
      .then((list) => {
        if (!cancelled) setEntries(list);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load your scan history. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [service]);

  async function handleDelete(id: string) {
    await service.deleteScan(id);
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }

  async function handleClear() {
    await service.clearScanHistory();
    setEntries([]);
  }

  const dateFormat = new Intl.DateTimeFormat(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="type-h1">{t('history.title')}</h1>
          <DataModeBadge mode={mode} />
        </div>
        <p className="type-body text-text-secondary-strong">{t('history.intro')}</p>
        <DataModeNotice mode={mode} />
      </header>

      {error ? (
        <Alert variant="error" title={t('history.title')}>
          <p>{error}</p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => {
              setLoading(true);
              setError(null);
              void load();
            }}
          >
            {t('common.retry')}
          </Button>
        </Alert>
      ) : loading ? (
        <Skeleton className="h-24 w-full" />
      ) : entries.length === 0 ? (
        <EmptyState
          icon={History}
          title={t('history.empty')}
          description={t('history.emptyBody')}
        />
      ) : (
        <>
          <div className="flex justify-end">
            <Button
              variant="danger"
              icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
              onClick={() => setConfirmClear(true)}
            >
              {t('history.deleteAll')}
            </Button>
          </div>
          <ul className="space-y-3">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Card padding="sm" className="sm:p-5">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-info-soft text-primary-dark">
                      <ScanLine aria-hidden="true" className="h-6 w-6" />
                    </span>
                    <div className="min-w-0 flex-1 basis-40">
                      <h2 className="type-h3 break-words">
                        {entry.medicineLabel ?? t('history.unknownMedicine')}
                      </h2>
                      <p className="type-body-sm text-text-secondary-strong">
                        {scanTypeLabel[entry.scanType]}
                        {entry.barcodeValue ? ` · ${entry.barcodeValue}` : ''} ·{' '}
                        <time dateTime={entry.createdAt}>
                          {dateFormat.format(new Date(entry.createdAt))}
                        </time>
                      </p>
                    </div>
                    <Badge variant={entry.matchedStatus === 'matched' ? 'success' : 'warning'}>
                      {statusLabel[entry.matchedStatus]}
                    </Badge>
                    <Button
                      variant="secondary"
                      aria-label={`${t('history.delete')}: ${entry.medicineLabel ?? entry.id}`}
                      icon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
                      onClick={() => void handleDelete(entry.id)}
                    >
                      {t('common.delete')}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <Dialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title={t('history.deleteAll')}
        description={t('history.deleteAllConfirm')}
        confirmLabel={t('history.deleteAll')}
        cancelLabel={t('common.cancel')}
        destructive
        onConfirm={() => void handleClear()}
      />
    </div>
  );
}
