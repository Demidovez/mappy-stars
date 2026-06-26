"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { useLocale } from "@/shared/lib/i18n";
import {
  errorPageButtonClassName,
  errorPageDescriptionClassName,
  errorPageMainClassName,
  ErrorPageSupportLink,
  errorPageTitleClassName,
} from "@/widgets/contact-support";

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
    <main className={errorPageMainClassName}>
      <div className="mx-auto w-full max-w-[480px]">
        <h1 className={errorPageTitleClassName}>{t("errorPageTitle")}</h1>
        <p className={errorPageDescriptionClassName}>{t("errorPageDescription")}</p>
        <div className="mt-8 flex flex-col items-center gap-4">
          <button className={errorPageButtonClassName} onClick={reset} type="button">
            {t("errorPageRetry")}
          </button>
          <ErrorPageSupportLink digest={error.digest} errorMessage={error.message} />
        </div>
      </div>
    </main>
  );
};

export default ErrorPage;
