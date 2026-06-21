"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

import { useLocale } from "@/shared/lib/i18n";
import { primaryActionClass } from "@/shared/ui/landing-form-classes";
import { ErrorPageSupportLink } from "@/widgets/contact-support";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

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
    <main
      className="flex min-h-screen flex-col items-center justify-center px-4 text-center text-[#00373e] sm:px-6"
      style={{ backgroundColor: MARKETING_CREAM }}
    >
      <div className="mx-auto w-full max-w-[480px]">
        <h1 className="text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl">{t("errorPageTitle")}</h1>
        <p className="mt-4 text-[17px] leading-snug tracking-[0.3px] text-red-600">{t("errorPageDescription")}</p>
        <div className="mt-8 flex flex-col items-center gap-4">
          <button className={primaryActionClass} onClick={reset} type="button">
            {t("errorPageRetry")}
          </button>
          <ErrorPageSupportLink digest={error.digest} errorMessage={error.message} />
        </div>
      </div>
    </main>
  );
};

export default ErrorPage;
