"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect, useSyncExternalStore } from "react";

import { getClientLocale, type Locale, translateKey } from "@/shared/lib/i18n";
import { Button } from "@/shared/ui";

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

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang={locale} suppressHydrationWarning>
      <body>
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-5 text-center">
          <h1 className="text-4xl font-semibold text-foreground md:text-5xl" suppressHydrationWarning>
            {translateKey(locale, "errorPageTitle")}
          </h1>
          <p className="max-w-md text-base text-foreground/70" suppressHydrationWarning>
            {translateKey(locale, "errorPageDescription")}
          </p>
          <Button onClick={reset} suppressHydrationWarning type="button">
            {translateKey(locale, "errorPageRetry")}
          </Button>
        </main>
      </body>
    </html>
  );
};

export default GlobalError;
