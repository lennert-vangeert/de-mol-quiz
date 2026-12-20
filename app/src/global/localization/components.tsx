import React from "react";
import i18next from "i18next";
import { I18nextProvider, Trans } from "react-i18next";
import { Navigate, Outlet, useLocation, useParams } from "react-router-dom";
import { isLocale, useTranslate } from "./index";

// I18nProvider component that wraps your app with i18next context
export const I18nProvider = ({ children }: { children: React.ReactNode }) => (
  <I18nextProvider i18n={i18next}>{children}</I18nextProvider>
);

// A handy translation component leveraging react-i18next's Trans component
export const T = ({
  translationKey,
  textSubstitutions,
  componentSubstitutions,
}: {
  translationKey: string;
  textSubstitutions?: Record<string, string>;
  componentSubstitutions?: Record<string, React.ReactElement>;
}) => (
  <Trans
    i18nKey={translationKey}
    values={textSubstitutions}
    components={componentSubstitutions}
  />
);

// This component ensures that the URL and the i18n instance are in sync.
export function PushLocaleToRoute() {
  const { maybeLang } = useParams();
  const { pathname, ...locationWithoutPathname } = useLocation();
  const { locale } = useTranslate();

  // If there's no locale in the URL or it's invalid, inject the current locale
  if (!maybeLang || !isLocale(maybeLang)) {
    return (
      <Navigate
        to={{
          ...locationWithoutPathname,
          pathname: `/${locale}${pathname}`,
        }}
        replace
      />
    );
  }

  // If the URL's locale doesn't match the current locale, update it
  if (maybeLang !== locale) {
    return (
      <Navigate
        to={{
          ...locationWithoutPathname,
          pathname: `/${locale}${pathname.replace(maybeLang + "/", "")}`,
        }}
        replace
      />
    );
  }

  // All good? Render nested routes.
  return <Outlet />;
}
