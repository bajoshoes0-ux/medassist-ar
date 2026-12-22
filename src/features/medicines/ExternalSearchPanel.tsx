/**
 * External reference search (PROMPT 14) — lazy-loaded from MedicinesPage
 * so provider code stays out of the initial catalog chunk.
 *
 * French BDPM (ANSM) first, then US references (RxNorm / openFDA /
 * DailyMed), always unverified, never merged, no dosage advice.
 * French results are France-authorised products, not Moroccan registration.
 * Morocco/AMMPS is shown disabled: no public API exists (manual link).
 */
import { useMemo, useState } from 'react';
import { ExternalLink, Globe, Layers, SearchX } from 'lucide-react';

import { Alert } from '../../components/ui/Alert';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { SearchInput } from '../../components/ui/SearchInput';
import { Skeleton } from '../../components/ui/Skeleton';
import { useLanguage } from '../../i18n/LanguageContext';
import { ImmersiveMedicineCards } from '../immersive';
import {
  defaultProviders,
  searchExternal,
  NLM_ATTRIBUTION,
  OPENFDA_DISCLAIMER,
  type ExternalSearchMode,
  type MedicineDataProvider,
  type MedicineDetails,
  type MedicineSearchResult,
  type ProviderSearchGroup,
} from '../../services/providers';

export interface ExternalSearchPanelProps {
  providers?: MedicineDataProvider[];
  initialQuery?: string;
}

function errorMessage(group: ProviderSearchGroup): string {
  const error = group.error;
  if (!error) return 'Search failed.';
  if (error.kind === 'rate_limit')
    return `Rate limit reached${error.retryAfterSeconds ? ` — retry after about ${error.retryAfterSeconds}s` : ''}. Try again later.`;
  if (error.kind === 'timeout') return 'Request timed out. Check your connection and retry.';
  if (error.kind === 'network') return 'Network error. Check your connection and retry.';
  return error.message;
}

export function ExternalSearchPanel({
  providers: providersProp,
  initialQuery = '',
}: ExternalSearchPanelProps) {
  const { t } = useLanguage();
  const providers = useMemo(() => providersProp ?? defaultProviders(), [providersProp]);
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<ExternalSearchMode>('name');
  const [enabled, setEnabled] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(providers.map((p) => [p.id, p.available])),
  );
  const [groups, setGroups] = useState<ProviderSearchGroup[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [details, setDetails] = useState<Record<string, MedicineDetails>>({});
  const [detailError, setDetailError] = useState<Record<string, string>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [immersive, setImmersive] = useState<MedicineSearchResult | null>(null);

  const runSearch = async () => {
    const q = query.trim();
    if (!q || searching) return;
    setSearching(true);
    setGroups(null);
    setOpenId(null);
    try {
      const selected = providers.filter((p) => p.available && enabled[p.id]);
      setGroups(await searchExternal(q, mode, selected));
    } finally {
      setSearching(false);
    }
  };

  const toggleDetails = async (result: MedicineSearchResult) => {
    if (openId === result.id) {
      setOpenId(null);
      return;
    }
    setOpenId(result.id);
    if (details[result.id]) return;
    const provider = providers.find((p) => p.id === result.provider);
    if (!provider) return;
    try {
      const loaded = await provider.getDetails(result.providerId);
      setDetails((prev) => ({ ...prev, [result.id]: loaded }));
    } catch {
      setDetailError((prev) => ({
        ...prev,
        [result.id]: 'Could not load details from the provider. The source link still works.',
      }));
    }
  };

  const totalResults = groups?.reduce((sum, g) => sum + g.count, 0) ?? 0;
  const anyError = groups?.some((g) => !g.ok) ?? false;

  return (
    <section aria-labelledby="external-search-title" className="space-y-4">
      <div className="space-y-2">
        <h2 id="external-search-title" className="type-h2 flex items-center gap-2">
          <Globe aria-hidden="true" className="h-6 w-6 text-primary-dark" />
          {t('external.title')}
        </h2>
        <p className="type-body max-w-2xl text-text-secondary-strong">{t('external.intro')}</p>
      </div>

      <Alert variant="info" title="France (BDPM) first — not Moroccan registration">
        <p>
          French results come from the Base de données publique des médicaments (ANSM) and describe
          products authorised in France; US results describe US-market products. Neither proves
          Moroccan registration or that the record matches the box in your hand. No dosage advice —
          always check the packaging, leaflet and pharmacist.
        </p>
      </Alert>

      <div className="flex flex-wrap gap-2" role="group" aria-label="External search mode">
        {(['name', 'ingredient'] as ExternalSearchMode[]).map((value) => (
          <Button
            key={value}
            variant={mode === value ? 'primary' : 'secondary'}
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
          >
            {value === 'name' ? t('external.byName') : t('external.byIngredient')}
          </Button>
        ))}
      </div>

      <form
        className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          void runSearch();
        }}
      >
        <SearchInput
          label={t('external.searchLabel')}
          value={query}
          onValueChange={setQuery}
          placeholder={t('external.searchPlaceholder')}
          autoComplete="off"
        />
        <Button type="submit" loading={searching} disabled={!query.trim()}>
          {t('external.searchButton')}
        </Button>
      </form>

      <fieldset className="space-y-2">
        <legend className="type-label">{t('external.providers')}</legend>
        <div className="flex flex-wrap gap-3">
          {providers.map((provider) => (
            <label
              key={provider.id}
              className="type-body-sm flex min-h-11 items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2"
            >
              <input
                type="checkbox"
                className="h-5 w-5 accent-primary-dark"
                checked={provider.available && Boolean(enabled[provider.id])}
                disabled={!provider.available}
                onChange={(event) =>
                  setEnabled((prev) => ({ ...prev, [provider.id]: event.target.checked }))
                }
              />
              <span>
                {provider.name}
                <span className="text-text-secondary-strong"> · {provider.countryContext}</span>
              </span>
            </label>
          ))}
        </div>
        {providers
          .filter((p) => !p.available)
          .map((provider) => (
            <Alert key={provider.id} variant="info" title={`${provider.name} — manual check only`}>
              <p>{provider.unavailableReason}</p>
              {provider.manualSearchUrl ? (
                <a
                  href={provider.manualSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary-dark underline"
                >
                  {t('external.moroccoManual')}
                  <ExternalLink aria-hidden="true" className="h-4 w-4" />
                </a>
              ) : null}
            </Alert>
          ))}
      </fieldset>

      <p className="type-body-sm text-text-secondary-strong">{t('external.privacy')}</p>

      {searching ? (
        <div aria-busy="true" className="space-y-3">
          <p role="status" className="type-body-sm text-text-secondary-strong">
            {t('external.searching')}
          </p>
          {[0, 1, 2].map((i) => (
            <Card key={i} aria-hidden="true">
              <Skeleton variant="text" className="w-2/3" />
              <Skeleton variant="text" className="mt-2 w-1/2" />
            </Card>
          ))}
        </div>
      ) : null}

      {groups !== null && !searching ? (
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.provider.id} className="space-y-3">
              <h3 className="type-h3">
                {group.provider.name} · {group.provider.countryContext}
                {group.ok ? (
                  <span className="text-text-secondary-strong"> — {group.count}</span>
                ) : null}
              </h3>
              {!group.ok ? (
                <Alert variant="error" title={`${group.provider.name} unavailable`}>
                  <p>{errorMessage(group)}</p>
                </Alert>
              ) : null}
              {group.results.length > 0 ? (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {group.results.map((result) => {
                    const detail = details[result.id];
                    const isOpen = openId === result.id;
                    return (
                      <li key={result.id} className="min-w-0">
                        <Card className="h-full space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="info">{result.providerName}</Badge>
                            <Badge variant="neutral">
                              {result.countryContext === 'France'
                                ? t('external.franceContext')
                                : t('external.usContext')}
                            </Badge>
                            <Badge variant="warning">{t('external.unverified')}</Badge>
                          </div>
                          <p className="type-h3 break-words">{result.brandName}</p>
                          <dl className="type-body-sm space-y-1">
                            {result.genericName ? (
                              <div>
                                <dt className="inline font-semibold">Generic: </dt>
                                <dd className="inline">{result.genericName}</dd>
                              </div>
                            ) : null}
                            {result.manufacturer ? (
                              <div>
                                <dt className="inline font-semibold">Manufacturer/labeler: </dt>
                                <dd className="inline">{result.manufacturer}</dd>
                              </div>
                            ) : null}
                            {result.form ? (
                              <div>
                                <dt className="inline font-semibold">Form: </dt>
                                <dd className="inline">{result.form}</dd>
                              </div>
                            ) : null}
                            {result.activeIngredients.length > 0 ? (
                              <div>
                                <dt className="inline font-semibold">Ingredients: </dt>
                                <dd className="inline">{result.activeIngredients.join(', ')}</dd>
                              </div>
                            ) : null}
                            {result.description ? (
                              <div>
                                <dt className="inline font-semibold">Reference: </dt>
                                <dd className="inline">{result.description}</dd>
                              </div>
                            ) : null}
                          </dl>
                          <p className="type-body-sm text-text-secondary-strong">
                            {t('external.retrieved')}{' '}
                            {new Date(result.retrievedAt).toLocaleDateString()}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              aria-expanded={isOpen}
                              onClick={() => void toggleDetails(result)}
                            >
                              {isOpen ? t('external.hideDetails') : t('external.details')}
                            </Button>
                            <Button
                              size="sm"
                              icon={<Layers aria-hidden="true" className="h-4 w-4" />}
                              onClick={() => setImmersive(result)}
                            >
                              {t('external.immersive')}
                            </Button>
                            <a
                              href={result.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-11 items-center gap-1.5 px-2 text-body-sm font-semibold text-primary-dark underline sm:min-h-9"
                            >
                              {t('external.source')}
                              <ExternalLink aria-hidden="true" className="h-4 w-4" />
                            </a>
                          </div>
                          {isOpen ? (
                            <div className="space-y-3 border-t border-border pt-3">
                              <Alert
                                variant="warning"
                                title={`${result.countryContext} reference — unverified`}
                              >
                                <p>
                                  This describes a {result.countryContext} reference record, not
                                  proof of Moroccan registration or of identity with your box.
                                  Confirm everything against your packaging and ask a pharmacist. No
                                  dosage advice is given.
                                </p>
                              </Alert>
                              {detailError[result.id] ? (
                                <Alert variant="error" title="Details unavailable">
                                  <p>{detailError[result.id]}</p>
                                </Alert>
                              ) : detail ? (
                                <>
                                  {detail.publishedDate ? (
                                    <p className="type-body-sm">
                                      Label published: {detail.publishedDate}
                                    </p>
                                  ) : null}
                                  {detail.providerLabelSections.length > 0 ? (
                                    <div className="space-y-2">
                                      <p className="type-label">{t('external.labelSections')}</p>
                                      {detail.providerLabelSections.map((section) => (
                                        <details
                                          key={section.title}
                                          className="rounded-lg border border-border bg-surface-secondary p-3"
                                        >
                                          <summary className="type-label cursor-pointer">
                                            {section.title}
                                          </summary>
                                          <p className="type-body-sm mt-2 break-words whitespace-pre-wrap">
                                            {section.text}
                                          </p>
                                        </details>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="type-body-sm text-text-secondary-strong">
                                      No provider label sections are shown for this record. Use the
                                      source link for the full reference.
                                    </p>
                                  )}
                                  <p className="type-body-sm text-text-secondary-strong">
                                    {group.provider.attribution}
                                  </p>
                                </>
                              ) : (
                                <p role="status" className="type-body-sm">
                                  {t('external.searching')}
                                </p>
                              )}
                            </div>
                          ) : null}
                        </Card>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          ))}

          {totalResults === 0 && !anyError ? (
            <EmptyState
              icon={SearchX}
              title={t('external.emptyTitle')}
              description={t('external.emptyBody')}
            />
          ) : null}
        </div>
      ) : null}

      <details className="rounded-lg border border-border bg-surface-secondary p-4">
        <summary className="type-label cursor-pointer">{t('external.attribution')}</summary>
        <div className="type-body-sm mt-2 space-y-2">
          <p>{NLM_ATTRIBUTION}</p>
          <p>{OPENFDA_DISCLAIMER}</p>
          <p>
            France: Base de données publique des médicaments (BDPM), ANSM/HAS/Assurance Maladie,
            Licence Ouverte — source and data dates are shown with each record; reuse confers no
            official endorsement. DailyMed and RxNorm data: U.S. National Library of Medicine.
            Morocco: AMMPS official database is linked for manual checking only — no public API, no
            scraping.
          </p>
        </div>
      </details>
      {immersive ? (
        <ImmersiveMedicineCards
          medicine={{
            brandName: immersive.brandName,
            genericName: immersive.genericName || undefined,
            manufacturer: immersive.manufacturer || undefined,
            form: immersive.form || undefined,
            strength: immersive.strength,
            activeIngredients: immersive.activeIngredients,
            presentationLabel: immersive.description,
            description: immersive.description,
            barcode: immersive.barcode,
            sourceName: immersive.sourceName,
            sourceUrl: immersive.sourceUrl,
            verificationStatus: immersive.verificationStatus,
            countryContext: immersive.countryContext,
          }}
          onClose={() => setImmersive(null)}
        />
      ) : null}
    </section>
  );
}

export default ExternalSearchPanel;
