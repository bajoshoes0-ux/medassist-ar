import { lazy, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Pill, SearchX } from 'lucide-react';

import { Disclaimer } from '../../components/shared/Disclaimer';
import { useLanguage } from '../../i18n/LanguageContext';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Dropdown } from '../../components/ui/Dropdown';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { Skeleton } from '../../components/ui/Skeleton';
import { medicineService, type MedicineService } from '../../services/medicineService';
import type { Medicine } from '../../types/medicine';
import { MedicineCard } from './MedicineCard';

// Lazy: external provider code loads only with the catalog's external panel.
const ExternalSearchPanel = lazy(() => import('./ExternalSearchPanel'));

type CatalogState =
  { key: string; status: 'error' } | { key: string; status: 'ready'; medicines: Medicine[] };

const ALL_FORMS = '';

function CatalogSkeleton() {
  const { t } = useLanguage();
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <p
        role="status"
        className="type-body-sm text-text-secondary-strong sm:col-span-2 xl:col-span-3"
      >
        {t('catalog.loading')}
      </p>
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <Card key={index} aria-hidden="true">
          <div className="flex items-center gap-3">
            <Skeleton variant="circle" className="h-11 w-11 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton variant="text" className="w-2/3" />
              <Skeleton variant="text" className="w-1/2" />
            </div>
          </div>
          <div className="mt-5 space-y-2">
            <Skeleton variant="text" className="w-full" />
            <Skeleton variant="text" className="w-5/6" />
            <Skeleton variant="text" className="w-3/4" />
          </div>
        </Card>
      ))}
    </div>
  );
}

/**
 * /medicines — medicine catalog with search and form filter (PROMPT 05).
 *
 * Data comes through the `MedicineService` abstraction (demo dataset for
 * now). Every record is fictitious demonstration data and is labelled as
 * such; nothing here is a real product or clinical information.
 */
export function MedicinesPage({ service = medicineService }: { service?: MedicineService }) {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(ALL_FORMS);
  const [forms, setForms] = useState<string[]>([]);
  const [result, setResult] = useState<CatalogState | null>(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    service
      .listForms()
      .then((availableForms) => {
        if (!cancelled) setForms(availableForms);
      })
      .catch(() => {
        // The search effect below surfaces the error state with retry.
      });
    return () => {
      cancelled = true;
    };
  }, [service, reloadCount]);

  // Loading is derived: until the effect resolves for the current
  // query/form/reload key, there is no matching result to show.
  const requestKey = `${query}|${form}|${reloadCount}`;
  const state: CatalogState | { status: 'loading' } =
    result && result.key === requestKey ? result : { status: 'loading' };

  useEffect(() => {
    let cancelled = false;
    service
      .searchMedicines({ query, form })
      .then((medicines) => {
        if (!cancelled) setResult({ key: requestKey, status: 'ready', medicines });
      })
      .catch(() => {
        if (!cancelled) setResult({ key: requestKey, status: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [service, query, form, requestKey]);

  const clearSearchAndFilters = () => {
    setQuery('');
    setForm(ALL_FORMS);
  };

  const resultCount = state.status === 'ready' ? state.medicines.length : null;

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="type-h1">{t('catalog.title')}</h1>
        <p className="type-body max-w-2xl text-text-secondary-strong">{t('catalog.intro')}</p>
      </header>

      <Alert variant="warning" title="Demonstration data">
        <p>
          This catalog currently contains fictitious demonstration records only — invented brand
          names and manufacturers, clearly marked “Demo”. They are not real products and not
          clinical information. External France (BDPM) and US reference search is available below,
          kept separate and labelled unverified — it is not verified Moroccan product data.
        </p>
      </Alert>

      <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <SearchInput
          label={t('catalog.searchLabel')}
          value={query}
          onValueChange={setQuery}
          placeholder={t('catalog.searchPlaceholder')}
          autoComplete="off"
        />
        <Dropdown
          label={t('catalog.filterByForm')}
          value={form}
          onValueChange={setForm}
          options={[
            { value: ALL_FORMS, label: t('catalog.allForms') },
            ...forms.map((availableForm) => ({ value: availableForm, label: availableForm })),
          ]}
        />
      </div>

      <p aria-live="polite" className="type-body-sm text-text-secondary-strong">
        {resultCount === null
          ? t('catalog.searching')
          : resultCount === 1
            ? t('catalog.oneFound')
            : t('catalog.manyFound', { count: resultCount })}
      </p>

      {state.status === 'loading' ? <CatalogSkeleton /> : null}

      {state.status === 'error' ? (
        <Alert variant="error" title="Could not load the catalog">
          <p>
            Something went wrong while loading medicines. No data is shown rather than guessing.
          </p>
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => setReloadCount((count) => count + 1)}
          >
            {t('common.retry')}
          </Button>
        </Alert>
      ) : null}

      {state.status === 'ready' && state.medicines.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={t('catalog.noResults')}
          description="No catalog record matches your search and filter. Check the spelling, or clear the search and filter to see the whole catalog."
          action={
            <Button variant="secondary" onClick={clearSearchAndFilters}>
              {t('catalog.clearFilters')}
            </Button>
          }
        />
      ) : null}

      {state.status === 'ready' && state.medicines.length > 0 ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {state.medicines.map((medicine) => (
            <li key={medicine.id} className="min-w-0">
              <MedicineCard medicine={medicine} />
            </li>
          ))}
        </ul>
      ) : null}

      <p className="type-body-sm flex items-center gap-2 text-text-secondary-strong">
        <Pill aria-hidden="true" className="h-4 w-4 shrink-0" />
        Missing a medicine? Try the external reference search below — nothing is invented for
        products that are not in the catalog. French results are not Moroccan registration.
      </p>

      <Suspense
        fallback={
          <p role="status" className="type-body-sm text-text-secondary-strong">
            {t('external.searching')}
          </p>
        }
      >
        <ExternalSearchPanel initialQuery={searchParams.get('external') ?? ''} />
      </Suspense>

      <Disclaimer />
    </div>
  );
}
