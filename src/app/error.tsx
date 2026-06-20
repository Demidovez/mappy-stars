"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { Button } from "@/shared/ui";

interface ErrorProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

const ErrorPage = ({ error, reset }: ErrorProps) => {
  const { t } = useLocale();

  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-5 text-center">
      <h1 className="text-4xl font-semibold text-foreground md:text-5xl">{t("errorPageTitle")}</h1>
      <p className="max-w-md text-base text-foreground/70">{t("errorPageDescription")}</p>
      <Button onClick={reset} type="button">
        {t("errorPageRetry")}
      </Button>
    </main>
  );
};

export default ErrorPage;
