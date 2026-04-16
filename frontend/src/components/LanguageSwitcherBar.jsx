import { useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';

const labels = {
  fr: {
    topLabel: 'Hopital Intelligent - Plateforme Hospitaliere Integree',
    emergency: 'Urgences',
  },
  en: {
    topLabel: 'Smart Hospital - Integrated Hospital Platform',
    emergency: 'Emergency',
  },
  ar: {
    topLabel: 'المستشفى الذكي - المنصة الاستشفائية المندمجة',
    emergency: 'الطوارئ',
  },
};

const LanguageSwitcherBar = () => {
  const { lang, dir, setLang } = useLanguage();
  const text = useMemo(() => labels[lang] || labels.fr, [lang]);

  const langButtons = [
    { key: 'fr', label: 'FR' },
    { key: 'en', label: 'EN' },
    { key: 'ar', label: 'AR' },
  ];

  return (
    <header dir={dir} className="sticky top-0 z-50 border-b border-slate-700 bg-slate-950/95 px-4 py-2 text-xs text-slate-200 backdrop-blur sm:px-8">
      <div className="app-shell flex flex-wrap items-center justify-between gap-3">
        <p>{text.topLabel}</p>
        <div className="flex items-center gap-3">
          {langButtons.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setLang(item.key)}
              aria-pressed={lang === item.key}
              className={`rounded-full px-2.5 py-0.5 font-semibold transition ${
                lang === item.key ? 'bg-cyan-400 text-slate-900' : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}

          <span className="rounded-full bg-rose-500 px-2 py-0.5 font-semibold text-white">
            {text.emergency}: +212 5 22 99 11 11
          </span>
        </div>
      </div>
    </header>
  );
};

export default LanguageSwitcherBar;
