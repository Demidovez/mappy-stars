"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";

import { useAuth } from "@/entities/user";
import { verifyEmail } from "@/shared/api";
import { cn } from "@/shared/lib";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { primaryActionClass } from "@/widgets/auth-modal/constants";
import { ErrorPageSupportLink } from "@/widgets/contact-support";
import { MARKETING_CREAM } from "@/widgets/header/marketing-layout";

type VerifyState = "error" | "loading" | "success";

function VerifyEmailPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { locale, t } = useLocale();
  const { establishSession, isLoading } = useAuth();
  const [state, setState] = useState<VerifyState>("loading");
  const [errorMessage, setErrorMessage] = useState<null | string>(null);
  const userId = searchParams.get("userId") ?? undefined;
  const secret = searchParams.get("secret") ?? undefined;
  const hasVerificationParams = Boolean(userId && secret);

  useEffect(() => {
    if (isLoading || !userId || !secret) {
      return;
    }

    let cancelled = false;

    void verifyEmail({ userId, secret })
      .then((result) => {
        if (cancelled) {
          return;
        }

        establishSession({
          accessToken: result.accessToken,
          user: result.user,
        });
        setState("success");
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }

        reportUnexpectedError(error, { feature: "auth", surface: "client", action: "verify-email-link" });
        setErrorMessage(resolveApiErrorMessage(error, { locale, t }, "authFailed"));
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [establishSession, isLoading, locale, secret, t, userId]);

  const handleContinue = useCallback(() => {
    router.push("/projects");
  }, [router]);

  const handleGoHome = useCallback(() => {
    router.push("/");
  }, [router]);

  if (isLoading && !hasVerificationParams) {
    return (
      <div
        className="flex min-h-screen items-center justify-center text-[#00373e] antialiased"
        style={{ backgroundColor: MARKETING_CREAM }}
      >
        <main className="mx-auto max-w-[480px] px-4 text-center">
          <p className="text-[17px] tracking-[0.3px] text-[#00373e]/85">{t("authVerifyPageLoading")}</p>
        </main>
      </div>
    );
  }

  if (!hasVerificationParams) {
    return (
      <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
        <main className="mx-auto flex min-h-screen max-w-[480px] flex-col justify-center px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-8 sm:px-6">
          <div className="text-center">
            <h1 className="text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl">
              {t("authVerifyPageErrorTitle")}
            </h1>
            <div className="mt-8 flex flex-col items-center gap-4">
              <button className={primaryActionClass} onClick={handleGoHome} type="button">
                {t("authVerifyPageGoHome")}
              </button>
              <ErrorPageSupportLink errorMessage={t("authVerifyPageErrorTitle")} />
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[#00373e] antialiased" style={{ backgroundColor: MARKETING_CREAM }}>
      <main className="mx-auto flex min-h-screen max-w-[480px] flex-col justify-center px-4 pb-[max(30px,env(safe-area-inset-bottom))] pt-8 sm:px-6">
        {state === "loading" ? (
          <p className="text-center text-[17px] tracking-[0.3px] text-[#00373e]/85">{t("authVerifyPageLoading")}</p>
        ) : null}

        {state === "success" ? (
          <div className="text-center">
            <h1 className="text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl">
              {t("authVerifyPageSuccessTitle")}
            </h1>
            <p className="mt-4 text-[17px] leading-snug tracking-[0.3px] text-[#00373e]/85">
              {t("authVerifyPageSuccessBody")}
            </p>
            <button className={cn(primaryActionClass, "mt-8")} onClick={handleContinue} type="button">
              {t("authVerifyPageGoProjects")}
            </button>
          </div>
        ) : null}

        {state === "error" ? (
          <div className="text-center">
            <h1 className="text-balance text-3xl font-bold tracking-[0.5px] sm:text-4xl">
              {t("authVerifyPageErrorTitle")}
            </h1>
            {errorMessage ? (
              <p className="mt-4 text-[17px] leading-snug tracking-[0.3px] text-red-600" role="alert">
                {errorMessage}
              </p>
            ) : null}
            <div className="mt-8 flex flex-col items-center gap-4">
              <button className={primaryActionClass} onClick={handleGoHome} type="button">
                {t("authVerifyPageGoHome")}
              </button>
              <ErrorPageSupportLink errorMessage={errorMessage ?? undefined} />
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailPageContent />
    </Suspense>
  );
}
