"use client";

import * as Sentry from "@sentry/nextjs";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import "@/app/globals.css";

import { getClientLocale, type Locale, LocaleProvider, translateKey } from "@/shared/lib/i18n";
import { Toaster } from "@/shared/ui";
import { primaryActionClass } from "@/shared/ui/landing-form-classes";
import { buildErrorReportContext, ContactSupportDialog } from "@/widgets/contact-support";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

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
      <body style={{ backgroundColor: MARKETING_CREAM }}>
        <LocaleProvider cookiePresent={false} initialLocale={locale}>
          <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center text-[#00373e] sm:px-6">
            <div className="mx-auto w-full max-w-[480px]">
              <h1 className="text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl" suppressHydrationWarning>
                {translateKey(locale, "errorPageTitle")}
              </h1>
              <p className="mt-4 text-[17px] leading-snug tracking-[0.3px] text-red-600" suppressHydrationWarning>
                {translateKey(locale, "errorPageDescription")}
              </p>
              <div className="mt-8 flex flex-col items-center gap-4">
                <button className={primaryActionClass} onClick={reset} suppressHydrationWarning type="button">
                  {translateKey(locale, "errorPageRetry")}
                </button>
                <button
                  className="text-[15px] font-medium tracking-[0.2px] text-[#00373e]/75 underline underline-offset-2 transition-colors hover:text-[#00373e]"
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
      </body>
    </html>
  );
};

export default GlobalError;
