import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';

import { DashboardPage } from '../features/dashboard/DashboardPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { LANGUAGE_STORAGE_KEY, LanguageProvider, useLanguage } from './LanguageContext';
import { translations } from './translations';

function Probe() {
  const { language, dir, speechLang, t } = useLanguage();
  return (
    <p>
      {language}|{dir}|{speechLang}|{t('nav.medicines')}
    </p>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  delete document.documentElement.dataset.textSize;
});

describe('translations dictionary', () => {
  it('fr/ar cover every English key with non-empty strings', () => {
    const keys = Object.keys(translations.en) as (keyof typeof translations.en)[];
    for (const lang of ['fr', 'ar'] as const) {
      for (const key of keys) {
        expect(translations[lang][key], `${lang}:${key}`).toBeTruthy();
      }
    }
  });
});

describe('LanguageProvider', () => {
  it('defaults to English LTR', () => {
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByText('en|ltr|en-GB|My Medicines')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('Arabic sets lang=ar dir=rtl and Arabic strings', () => {
    render(
      <LanguageProvider initialLanguage="ar">
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByText('ar|rtl|ar-SA|أدويتي')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('restores the persisted language from localStorage', () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr');
    render(
      <LanguageProvider>
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByText('fr|ltr|fr-FR|Mes médicaments')).toBeInTheDocument();
  });

  it('renders the dashboard in Arabic (RTL) with translated headings/CTAs', () => {
    render(
      <MemoryRouter>
        <LanguageProvider initialLanguage="ar">
          <DashboardPage />
        </LanguageProvider>
      </MemoryRouter>,
    );
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getByRole('heading', { name: /مرحباً بك/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'إجراءات سريعة' })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /مسح دواء/ }).length).toBeGreaterThan(0);
  });

  it('Settings switches language + text size and persists both', () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <SettingsPage />
        </LanguageProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    // Honest translation-coverage note is shown.
    expect(screen.getByText(/remain in English for now/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole('combobox', { name: 'Language' }), {
      target: { value: 'fr' },
    });
    expect(screen.getByRole('heading', { name: 'Paramètres' })).toBeInTheDocument();
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('fr');
    expect(document.documentElement.lang).toBe('fr');

    fireEvent.click(screen.getByLabelText('Grand'));
    expect(document.documentElement.dataset.textSize).toBe('large');
  });
});
