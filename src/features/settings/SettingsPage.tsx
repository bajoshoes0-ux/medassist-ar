import { useId, type ReactNode } from 'react';
import { Accessibility, Globe, Info, Languages, Type, type LucideIcon } from 'lucide-react';

import { Disclaimer } from '../../components/shared/Disclaimer';
import { Card } from '../../components/ui/Card';
import { useLanguage, type TextSize } from '../../i18n/LanguageContext';
import { LANGUAGES, isLanguage } from '../../i18n/translations';
import { cn } from '../../utils/cn';

const selectClass =
  'min-h-11 w-full rounded-md border border-border bg-surface px-3 text-body text-text-primary shadow-card transition hover:border-accent focus:border-primary-dark focus:outline-none';

function SettingsSection({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string;
  icon: LucideIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-2">
      <h2 id={id} className="type-h2 flex items-center gap-2">
        <Icon aria-hidden="true" className="h-6 w-6 shrink-0 text-primary-dark" />
        {title}
      </h2>
      <Card className="space-y-3">{children}</Card>
    </section>
  );
}

/**
 * /settings — language (EN/FR/AR with RTL), text size and accessibility
 * information (PROMPT 11). Choices persist in localStorage and apply
 * immediately across the app, including voice guidance language.
 */
export function SettingsPage() {
  const { language, setLanguage, textSize, setTextSize, t } = useLanguage();
  const languageSelectId = useId();
  const textSizeName = useId();
  const textSizeOptions: { value: TextSize; label: string }[] = [
    { value: 'standard', label: t('settings.textStandard') },
    { value: 'large', label: t('settings.textLarge') },
  ];

  return (
    <div className="space-y-5">
      <header className="space-y-2">
        <h1 className="type-h1">{t('settings.title')}</h1>
        <p className="type-body max-w-2xl text-text-secondary-strong">{t('settings.intro')}</p>
      </header>

      <SettingsSection
        id="settings-language-heading"
        icon={Languages}
        title={t('settings.language')}
      >
        <p className="type-body-sm text-text-secondary-strong">
          {t('settings.languageDescription')}
        </p>
        <div className="max-w-sm space-y-1.5">
          <label htmlFor={languageSelectId} className="type-label block">
            {t('settings.language')}
          </label>
          <select
            id={languageSelectId}
            value={language}
            onChange={(event) => {
              if (isLanguage(event.target.value)) setLanguage(event.target.value);
            }}
            className={selectClass}
          >
            {LANGUAGES.map((entry) => (
              <option key={entry.code} value={entry.code}>
                {entry.label}
              </option>
            ))}
          </select>
        </div>
      </SettingsSection>

      <SettingsSection id="settings-text-size-heading" icon={Type} title={t('settings.textSize')}>
        <p className="type-body-sm text-text-secondary-strong">
          {t('settings.textSizeDescription')}
        </p>
        <fieldset>
          <legend className="sr-only">{t('settings.textSize')}</legend>
          <div className="flex flex-wrap gap-3">
            {textSizeOptions.map((option) => {
              const selected = textSize === option.value;
              return (
                <label
                  key={option.value}
                  className={cn(
                    'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-5 text-body-sm font-semibold shadow-card transition',
                    selected
                      ? 'border-primary-dark bg-info-soft text-primary-dark'
                      : 'border-border bg-surface text-text-primary hover:border-accent hover:bg-surface-secondary',
                  )}
                >
                  <input
                    type="radio"
                    name={textSizeName}
                    value={option.value}
                    checked={selected}
                    onChange={() => setTextSize(option.value)}
                    className="h-4 w-4 accent-primary-dark"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      </SettingsSection>

      <SettingsSection
        id="settings-accessibility-heading"
        icon={Accessibility}
        title={t('settings.accessibility')}
      >
        <p className="type-body-sm">{t('settings.accessibilityBody')}</p>
      </SettingsSection>

      <SettingsSection id="settings-coverage-heading" icon={Globe} title={t('settings.coverage')}>
        <p className="type-body-sm">{t('settings.coverageBody')}</p>
      </SettingsSection>

      <SettingsSection id="settings-about-heading" icon={Info} title={t('settings.about')}>
        <p className="type-body-sm">{t('settings.aboutBody')}</p>
      </SettingsSection>

      <Disclaimer />
    </div>
  );
}
