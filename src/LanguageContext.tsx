import React, { createContext, useContext, useState, useEffect } from 'react';
import { get, set } from 'idb-keyval';
import type { Language } from './i18n';

interface LanguageContextType {
  language: Language | null;
  setLanguage: (lang: Language) => void;
}

const LanguageContext = createContext<LanguageContextType>({ language: null, setLanguage: () => {} });

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language | null>(null);

  useEffect(() => {
    get('app-language').then(val => {
      if (val === 'en' || val === 'hi') {
        setLanguageState(val);
      } else {
        // null means language not selected yet
        setLanguageState(null);
      }
    });
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    set('app-language', lang).catch(console.error);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);
