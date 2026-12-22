/* eslint-disable react-refresh/only-export-components -- context + hook module */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  isLanguage,
  languageMeta,
  translate,
  type Language,
  type TranslationKey,
} from './translations';

export type TextSize = 'standard' | 'large';

export const LANGUAGE_STORAGE_KEY = 'medassist-ar.language';
export const TEXT_SIZE_STORAGE_KEY = 'medassist-ar.text-size';

export interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  dir: 'ltr' | 'rtl';
  speechLang: string;
  textSize: TextSize;
  setTextSize: (size: TextSize) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
}

function readStoredLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(stored) ? stored : 'en';
  } catch {
    return 'en';
  }
}

function readStoredTextSize(): TextSize {
  try {
    return window.localStorage.getItem(TEXT_SIZE_STORAGE_KEY) === 'large' ? 'large' : 'standard';
  } catch {
    return 'standard';
  }
}

/**
 * Default (English) value so isolated components render in tests without a
 * provider; the real app always mounts LanguageProvider (see App.tsx).
 */
const defaultValue: LanguageContextValue = {
  language: 'en',
  setLanguage: () => undefined,
  dir: 'ltr',
  speechLang: 'en-GB',
  textSize: 'standard',
  setTextSize: () => undefined,
  t: (key, vars) => translate('en', key, vars),
};

const LanguageContext = createContext<LanguageContextValue>(defaultValue);

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

/**
 * Language + accessibility preferences (PROMPT 11).
 * Persists to localStorage and mirrors onto <html lang/dir> and
 * <html data-text-size> so CSS logical properties flip the layout for
 * Arabic (RTL) and the large-text setting scales the rem-based type.
 */
export function LanguageProvider({
  children,
  initialLanguage,
}: {
  children: ReactNode;
  /** Test seam; defaults to the persisted choice, then English. */
  initialLanguage?: Language;
}) {
  const [language, setLanguageState] = useState<Language>(
    () => initialLanguage ?? readStoredLanguage(),
  );
  const [textSize, setTextSizeState] = useState<TextSize>(() => readStoredTextSize());

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode): the in-session choice still applies.
    }
  }, []);

  const setTextSize = useCallback((next: TextSize) => {
    setTextSizeState(next);
    try {
      window.localStorage.setItem(TEXT_SIZE_STORAGE_KEY, next);
    } catch {
      // See setLanguage.
    }
  }, []);

  const meta = languageMeta(language);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = meta.dir;
  }, [language, meta.dir]);

  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
  }, [textSize]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      dir: meta.dir,
      speechLang: meta.speechLang,
      textSize,
      setTextSize,
      t: (key, vars) => translate(language, key, vars),
    }),
    [language, setLanguage, meta.dir, meta.speechLang, textSize, setTextSize],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
