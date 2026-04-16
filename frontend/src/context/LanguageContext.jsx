import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'app:language';
const DEFAULT_LANGUAGE = 'fr';
const SUPPORTED_LANGUAGES = ['fr', 'en', 'ar'];

const LanguageContext = createContext(null);

const normalizeLanguage = (candidate) => {
  const normalized = String(candidate || '').trim().toLowerCase();
  return SUPPORTED_LANGUAGES.includes(normalized) ? normalized : DEFAULT_LANGUAGE;
};

const getDirectionByLanguage = (lang) => (lang === 'ar' ? 'rtl' : 'ltr');

const readInitialLanguage = () => {
  if (typeof window === 'undefined') {
    return DEFAULT_LANGUAGE;
  }

  return normalizeLanguage(window.localStorage.getItem(STORAGE_KEY));
};

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(readInitialLanguage);

  const setLang = (next) => {
    const normalized = normalizeLanguage(next);
    setLangState(normalized);

    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, normalized);
    }
  };

  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    document.documentElement.lang = lang;
    document.documentElement.dir = getDirectionByLanguage(lang);
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      dir: getDirectionByLanguage(lang),
      setLang,
    }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }

  return context;
};
