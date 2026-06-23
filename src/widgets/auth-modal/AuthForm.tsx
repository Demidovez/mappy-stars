"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useAuth } from "@/entities/user";
import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { formatPersonName } from "@/shared/lib/user-avatar";
import { PrimaryButtonContent } from "@/shared/ui";

import { resolveAuthFormSubmitLabel } from "./auth-form-helpers";
import { type AuthStep } from "./auth-form-step";
import { validateOtpCode, validateOtpEmail, validatePersonNamePart } from "./auth-validation";
import { AuthFormFields } from "./AuthFormFields";
import { AuthFormHeader } from "./AuthFormHeader";
import { primarySubmitClass } from "./constants";
import { buildGoogleOAuthStartUrl } from "./google-oauth";
import { GoogleSignInButton } from "./GoogleSignInButton";

const RESEND_COOLDOWN_SECONDS = 60;

function formatAuthErrorMessage(message: string): string {
  const splitIndex = message.indexOf(". ");

  if (splitIndex === -1) {
    return message;
  }

  return `${message.slice(0, splitIndex + 1)}\n${message.slice(splitIndex + 2)}`;
}

type AuthFormProps = {
  initialMode: AuthIntent;
  initialError?: null | string;
  initialStep?: AuthStep;
  onSuccess: () => Promise<void> | void;
  onStepChange?: (step: AuthStep) => void;
};

export const AuthForm = ({
  initialError = null,
  initialMode,
  initialStep = "credentials",
  onStepChange,
  onSuccess,
}: AuthFormProps) => {
  const { completeProfileName, sendOtp, session, verifyOtp } = useAuth();
  const { locale, t } = useLocale();
  const [mode, setMode] = useState<AuthIntent>(initialMode);
  const [step, setStep] = useState<AuthStep>(initialStep);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpUserId, setOtpUserId] = useState<null | string>(null);
  const [accountExistedAtSend, setAccountExistedAtSend] = useState(false);
  const [updatedAccountName, setUpdatedAccountName] = useState("");
  const [error, setError] = useState<null | string>(initialError);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const verifyInFlightRef = useRef(false);
  const otpValueRef = useRef("");

  useEffect(() => {
    otpValueRef.current = otp;
  }, [otp]);

  useEffect(() => {
    onStepChange?.(step);
  }, [onStepChange, step]);

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setResendCooldown((value) => value - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  const validateRegisterNames = useCallback((): boolean => {
    const firstNameError = validatePersonNamePart(firstName);

    if (firstNameError) {
      setError(t(firstNameError));

      return false;
    }

    const lastNameError = validatePersonNamePart(lastName);

    if (lastNameError) {
      setError(t(lastNameError));

      return false;
    }

    return true;
  }, [firstName, lastName, t]);

  const finishAuthFlow = useCallback(async () => {
    await onSuccess();
  }, [onSuccess]);

  const handleGoogleSignIn = useCallback(() => {
    setError(null);
    trackUmamiEvent(mode === "register" ? "auth_register_oauth_start" : "auth_login_oauth_start");
    window.location.href = buildGoogleOAuthStartUrl({
      firstName: mode === "register" ? firstName : undefined,
      intent: mode,
      lastName: mode === "register" ? lastName : undefined,
    });
  }, [firstName, lastName, mode]);

  const handleSendOtp = useCallback(async () => {
    setError(null);

    const normalizedEmail = email.trim();
    const validationKey = validateOtpEmail(normalizedEmail);

    if (validationKey) {
      setError(t(validationKey));

      return;
    }

    if (mode === "register" && !validateRegisterNames()) {
      return;
    }

    setIsLoading(true);
    trackUmamiEvent(mode === "register" ? "auth_register_otp_send" : "auth_login_otp_send");

    try {
      const result = await sendOtp({ email: normalizedEmail });

      setOtpUserId(result.userId);
      setAccountExistedAtSend(result.accountExists);
      setStep("otp");
      setOtp("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (authError) {
      trackUmamiEvent("auth_otp_send_failed");
      reportUnexpectedError(authError, { action: "otp-send", feature: "auth", surface: "client" });
      setError(resolveApiErrorMessage(authError, { locale, t }, "authFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [email, locale, mode, sendOtp, t, validateRegisterNames]);

  const handleVerifyOtp = useCallback(
    async (codeOverride?: string) => {
      if (!otpUserId || isLoading || verifyInFlightRef.current) {
        return;
      }

      setError(null);

      const normalizedOtp = (codeOverride ?? otpValueRef.current).trim();
      const validationKey = validateOtpCode(normalizedOtp);

      if (validationKey) {
        setError(t(validationKey));

        return;
      }

      verifyInFlightRef.current = true;
      setIsLoading(true);
      trackUmamiEvent("auth_otp_verify");

      try {
        const normalizedFirstName = firstName.trim();
        const normalizedLastName = lastName.trim();

        const pack = await verifyOtp({
          accountExistedAtSend,
          firstName: mode === "register" ? normalizedFirstName : undefined,
          intent: mode,
          lastName: mode === "register" ? normalizedLastName : undefined,
          otp: normalizedOtp,
          userId: otpUserId,
        });

        trackUmamiEvent("auth_otp_verify_success");

        if (pack.authOutcome?.needsProfileName) {
          setStep("profileName");

          return;
        }

        if (pack.authOutcome?.existingAccount && pack.authOutcome.nameUpdated) {
          setUpdatedAccountName(formatPersonName(normalizedFirstName, normalizedLastName) ?? "");
          setStep("existingAccountNotice");

          return;
        }

        await finishAuthFlow();
      } catch (authError) {
        trackUmamiEvent("auth_otp_verify_failed");
        reportUnexpectedError(authError, { action: "otp-verify", feature: "auth", surface: "client" });
        setError(resolveApiErrorMessage(authError, { locale, t }, "authFailed"));
      } finally {
        verifyInFlightRef.current = false;
        setIsLoading(false);
      }
    },
    [accountExistedAtSend, finishAuthFlow, firstName, isLoading, lastName, locale, mode, otpUserId, t, verifyOtp],
  );

  const handleSaveProfileName = useCallback(async () => {
    setError(null);

    if (!validateRegisterNames()) {
      return;
    }

    setIsLoading(true);

    try {
      await completeProfileName({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      await finishAuthFlow();
    } catch (authError) {
      reportUnexpectedError(authError, { action: "profile-name", feature: "auth", surface: "client" });
      setError(resolveApiErrorMessage(authError, { locale, t }, "authFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [completeProfileName, finishAuthFlow, firstName, lastName, locale, t, validateRegisterNames]);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || isResending) {
      return;
    }

    setError(null);
    setIsResending(true);
    trackUmamiEvent("auth_otp_resend");

    try {
      const result = await sendOtp({
        email: email.trim(),
        userId: otpUserId ?? undefined,
      });

      setOtpUserId(result.userId);
      setAccountExistedAtSend(result.accountExists);
      setOtp("");
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (resendError) {
      reportUnexpectedError(resendError, { action: "otp-resend", feature: "auth", surface: "client" });
      setError(resolveApiErrorMessage(resendError, { locale, t }, "authFailed"));
    } finally {
      verifyInFlightRef.current = false;
      setIsResending(false);
    }
  }, [email, isResending, locale, otpUserId, resendCooldown, sendOtp, t]);

  const handleResendClick = useCallback(() => {
    void handleResend();
  }, [handleResend]);

  const handleBackToCredentials = useCallback(() => {
    setStep("credentials");
    setOtp("");
    setOtpUserId(null);
    setAccountExistedAtSend(false);
    verifyInFlightRef.current = false;
    setError(null);
  }, []);

  const handleModeChange = useCallback((nextMode: AuthIntent) => {
    setMode(nextMode);
    setError(null);
  }, []);

  const handleLoginTabClick = useCallback(() => {
    handleModeChange("login");
  }, [handleModeChange]);

  const handleRegisterTabClick = useCallback(() => {
    handleModeChange("register");
  }, [handleModeChange]);

  const handleFormSubmit = useCallback(
    (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();

      if (step === "credentials") {
        void handleSendOtp();

        return;
      }

      if (step === "otp") {
        void handleVerifyOtp();

        return;
      }

      if (step === "profileName") {
        void handleSaveProfileName();

        return;
      }

      void finishAuthFlow();
    },
    [finishAuthFlow, handleSaveProfileName, handleSendOtp, handleVerifyOtp, step],
  );

  const handleFirstNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setFirstName(event.target.value);
    setError(null);
  }, []);

  const handleLastNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setLastName(event.target.value);
    setError(null);
  }, []);

  const handleEmailChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setError(null);
  }, []);

  const handleOtpChange = useCallback((nextOtp: string) => {
    setOtp(nextOtp);
    setError(null);
  }, []);

  const handleOtpComplete = useCallback(
    (code: string) => {
      void handleVerifyOtp(code);
    },
    [handleVerifyOtp],
  );

  const displayUpdatedAccountName =
    step === "existingAccountNotice"
      ? updatedAccountName || session?.user.displayName?.trim() || ""
      : updatedAccountName;

  return (
    <div className="text-[#00373e]">
      <AuthFormHeader
        email={email}
        mode={mode}
        onLoginTabClick={handleLoginTabClick}
        onRegisterTabClick={handleRegisterTabClick}
        step={step}
        t={t}
        updatedAccountName={displayUpdatedAccountName}
      />

      <form className="mt-4 flex flex-col gap-4" onSubmit={handleFormSubmit}>
        {step === "credentials" ? (
          <>
            <GoogleSignInButton label={t("authContinueWithGoogle")} onClick={handleGoogleSignIn} />

            <div className="flex items-center gap-3 text-[14px] tracking-[0.2px] text-[#00373e]/55">
              <span className="h-px flex-1 bg-[#00373e]/12" />
              <span>{t("authOrDivider")}</span>
              <span className="h-px flex-1 bg-[#00373e]/12" />
            </div>
          </>
        ) : null}

        <AuthFormFields
          email={email}
          firstName={firstName}
          isResending={isResending}
          lastName={lastName}
          mode={mode}
          onBackToCredentials={handleBackToCredentials}
          onEmailChange={handleEmailChange}
          onFirstNameChange={handleFirstNameChange}
          onLastNameChange={handleLastNameChange}
          onOtpChange={handleOtpChange}
          onOtpComplete={handleOtpComplete}
          onResendClick={handleResendClick}
          otp={otp}
          resendCooldown={resendCooldown}
          step={step}
          t={t}
        />

        {error ? (
          <div
            className="rounded-[20px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-[15px] leading-snug tracking-[0.2px] text-red-950/90"
            role="alert"
          >
            <span className="whitespace-pre-wrap">{formatAuthErrorMessage(error)}</span>
          </div>
        ) : null}

        <button aria-busy={isLoading || undefined} className={primarySubmitClass} disabled={isLoading} type="submit">
          <PrimaryButtonContent loading={isLoading}>{resolveAuthFormSubmitLabel(step, t)}</PrimaryButtonContent>
        </button>
      </form>
    </div>
  );
};
