// i18n.tsx
import React, { useCallback } from "react";
import i18next from "i18next";
import { initReactI18next, useTranslation } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// Import your translation files and assets
import en from "./_en.json";
import nl from "./_nl.json";
import { I18nProvider, PushLocaleToRoute, T } from "./components";

// Define supported locales and their types
export type Locale = "en" | "nl";

export type LocaleInfo = {
  id: Locale;
  label: string;
  translations: object;
};

export const locales: LocaleInfo[] = [
  { id: "en", label: "English", translations: en },
  { id: "nl", label: "Nederlands", translations: nl },
];

// Set the default locale
const defaultLocale: Locale = "nl";

// Type guard for locales
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && locales.some((l) => l.id === value);
}

// URL localization utilities
const extractLocale = (relURL: string) => {
  const pathComponents = relURL.split("/");
  if (isLocale(pathComponents[1])) {
    const locale = pathComponents[1] as Locale;
    pathComponents.splice(0, 2);
    return { locale, rest: `/${pathComponents.join("/")}` };
  } else {
    return { locale: null, rest: relURL };
  }
};

export const localizeURL = (locale: string, relURL: string) => {
  const { rest } = extractLocale(relURL);
  return `/${locale}${rest}`;
};

export const delocalizeURL = (relURL: string) => {
  const { rest } = extractLocale(relURL);
  return rest;
};

// Initialize i18next
i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    detection: {
      order: ["path"],
    },
    supportedLngs: locales.map((l) => l.id),
    resources: locales.reduce((acc, locale) => {
      acc[locale.id] = { translation: locale.translations };
      return acc;
    }, {} as Record<string, { translation: object }>),
    fallbackLng: defaultLocale,
    defaultNS: "translation",
    nsSeparator: false,
    keySeparator: false,
    interpolation: {
      escapeValue: false, // React handles escaping
    },
    debug: false,
  });

export { I18nProvider, PushLocaleToRoute, T };

// The useTranslate hook exposes t and tL (among other goodies)
export const useTranslate = (): UseTranslateResult => {
  const { i18n, t } = useTranslation();
  const { language: locale } = i18n;
  if (!isLocale(locale)) {
    throw new Error("Unsupported locale.");
  }
  const changeLocale = useCallback(
    (locale: string) => {
      (async () => {
        await i18n.changeLanguage(locale);
      })();
    },
    [i18n]
  );
  const tL = useCallback(
    (URL: string, localeId: string | undefined | null = undefined) => {
      if (localeId === undefined) {
        return localizeURL(locale, URL);
      } else if (localeId === null) {
        return delocalizeURL(URL);
      } else {
        return localizeURL(localeId, URL);
      }
    },
    [locale]
  );
  return {
    _i18n: i18next,
    t,
    T,
    tL,
    locale,
    changeLocale,
    locales,
  };
};

export type UseTranslateResult = {
  /** Lookup a translation by its key. */
  t: (key: string, substitutions?: Record<number, string>) => string;
  /** React component for translation using the Trans component. */
  T: React.FC<{
    translationKey: string;
    textSubstitutions?: Record<string, string>;
    componentSubstitutions?: Record<string, React.ReactElement>;
  }>;
  /**
   * Localize an internal URL:
   * - If localeId is undefined, it localizes for the current locale.
   * - If localeId is provided, it localizes for that locale.
   * - If localeId is null, it removes the locale from the URL.
   */
  tL: (URL: string, localeId?: string | null) => string;
  /** The current locale as a BCP 47 language tag. */
  locale: Locale;
  /** Function to change the current locale. */
  changeLocale: (language: Locale) => void;
  /** List of supported locales with their details. */
  locales: LocaleInfo[];
  /** The internal i18next instance. */
  _i18n: typeof i18next;
};

