"use client";

import * as Sentry from "@sentry/nextjs";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import "@/app/globals.css";

import { getClientLocale, type Locale, LocaleProvider, translateKey } from "@/shared/lib/i18n";
import { ThemeProvider, Toaster } from "@/shared/ui";
import {
  buildErrorReportContext,
  ContactSupportDialog,
  errorPageButtonClassName,
  errorPageDescriptionClassName,
  errorPageLinkClassName,
  errorPageMainClassName,
  errorPageTitleClassName,
} from "@/widgets/contact-support";

interface GlobalErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

function subscribeToLocale() {
  return () => {};
}

function getLocaleServerSnapshot(): Locale {
  return "en";
}

const GlobalError = ({ error, reset }: GlobalErrorProps) => {
  const locale = useSyncExternalStore(subscribeToLocale, getClientLocale, getLocaleServerSnapshot);
  const [supportOpen, setSupportOpen] = useState(false);

  const openSupport = useCallback(() => {
    setSupportOpen(true);
  }, []);

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  const reportContext = useMemo(
    () =>
      buildErrorReportContext({
        digest: error.digest,
        errorMessage: error.message,
        pageUrl: typeof window === "undefined" ? undefined : window.location.href,
      }),
    [error.digest, error.message],
  );

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="bg-background text-foreground">
        <ThemeProvider attribute="class" defaultTheme="light" disableTransitionOnChange enableSystem>
          <LocaleProvider cookiePresent={false} initialLocale={locale}>
            <main className={errorPageMainClassName}>
              <div className="mx-auto w-full max-w-[480px]">
                <h1 className={errorPageTitleClassName} suppressHydrationWarning>
                  {translateKey(locale, "errorPageTitle")}
                </h1>
                <p className={errorPageDescriptionClassName} suppressHydrationWarning>
                  {translateKey(locale, "errorPageDescription")}
                </p>
                <div className="mt-8 flex flex-col items-center gap-4">
                  <button className={errorPageButtonClassName} onClick={reset} suppressHydrationWarning type="button">
                    {translateKey(locale, "errorPageRetry")}
                  </button>
                  <button
                    className={errorPageLinkClassName}
                    onClick={openSupport}
                    suppressHydrationWarning
                    type="button"
                  >
                    {translateKey(locale, "errorPageContactSupportLink")}
                  </button>
                </div>
              </div>
            </main>

            <ContactSupportDialog onOpenChange={setSupportOpen} open={supportOpen} reportContext={reportContext} />
            <Toaster position="top-center" />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
};

export default GlobalError;
