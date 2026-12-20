import React from "react";
import { Outlet, useRouteError } from "react-router-dom";
import { I18nProvider } from "@global/localization";
import { logger } from "@global/utils/logger";
import ErrorPage from "./misc/errorPage";

export function Root({ children }: { children?: React.ReactNode }) {
  return <I18nProvider>{children ?? <Outlet />}</I18nProvider>;
}

// A simple error boundary that catches route errors and displays the NotFoundPage.
export function RootErrorBoundary() {
  const error = useRouteError();
  logger.error("Routing error", {
    error: error instanceof Error ? error.message : String(error),
  });

  // If error status is 404, you might choose to render a NotFoundPage or redirect.
  return (
    <Root>
      <ErrorPage />
    </Root>
  );
}
