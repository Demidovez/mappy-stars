"use client";

import { useCallback, useEffect, useState } from "react";

import { resendVerificationEmail } from "@/shared/api";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { PrimaryButtonContent } from "@/shared/ui";

const RESEND_COOLDOWN_SECONDS = 60;

type EmailVerificationFormProps = {
  email: string;
  password: string;
  emailInitiallySent?: boolean;
  onSignIn?: () => void;
};

export const EmailVerificationForm = ({
  email,
  emailInitiallySent = true,
  onSignIn,
  password,
}: EmailVerificationFormProps) => {
  const { locale, t } = useLocale();
  const [error, setError] = useState<null | string>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(emailInitiallySent ? RESEND_COOLDOWN_SECONDS : 0);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setResendCooldown((value) => value - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || isResending) {
      return;
    }

    setError(null);
    setIsResending(true);

    try {
      await resendVerificationEmail({ email, password });
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (resendError) {
      reportUnexpectedError(resendError, { feature: "auth", surface: "client", action: "verify-email-resend" });
      setError(resolveApiErrorMessage(resendError, { locale, t }, "authFailed"));
    } finally {
      setIsResending(false);
    }
  }, [email, isResending, locale, password, resendCooldown, t]);

  const handleResendClick = useCallback(() => {
    void handleResend();
  }, [handleResend]);

  return (
    <div className="text-[#00373e]">
      <div className="flex flex-col gap-2 text-center sm:text-left">
        <h2
          className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] sm:text-4xl"
          id="auth-verify-title"
        >
          {t("authVerifyTitle")}
        </h2>
        <p className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
          {emailInitiallySent ? (
            <>
              <span className="block">{t("authVerifyHintLine1").replace("{{email}}", email)}</span>
              <span className="block">{t("authVerifyHintLine2")}</span>
              <span className="block">{t("authVerifyHintAfterLink")}</span>
            </>
          ) : (
            <>
              <span className="block">{t("authVerifyHintSendFailed")}</span>
              <span className="block">{t("authVerifyHintSendFailedResend")}</span>
            </>
          )}
        </p>
      </div>

      <div aria-labelledby="auth-verify-title" className="mt-8 flex flex-col gap-4">
        {error ? (
          <div
            className="rounded-[20px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-[15px] leading-snug tracking-[0.2px] text-red-950/90"
            role="alert"
          >
            <span className="whitespace-pre-wrap">{error}</span>
          </div>
        ) : null}

        <button
          aria-busy={isResending || undefined}
          className="relative inline-flex h-[54px] cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e] px-10 text-[17px] font-semibold tracking-[0.4px] text-white transition-colors duration-200 ease-out hover:bg-[#0a4f58] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-60"
          disabled={resendCooldown > 0 || isResending}
          onClick={handleResendClick}
          type="button"
        >
          <PrimaryButtonContent loading={isResending}>
            {resendCooldown > 0
              ? t("authVerifyResendCooldown").replace("{{seconds}}", String(resendCooldown))
              : t("authVerifyResend")}
          </PrimaryButtonContent>
        </button>

        {onSignIn ? (
          <button
            className="text-[15px] font-medium tracking-[0.2px] text-[#00373e]/75 transition-colors hover:text-[#00373e]"
            onClick={onSignIn}
            type="button"
          >
            {t("authVerifyGoToLogin")}
          </button>
        ) : null}
      </div>
    </div>
  );
};
