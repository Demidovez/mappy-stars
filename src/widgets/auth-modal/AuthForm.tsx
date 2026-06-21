"use client";

import { useCallback, useState } from "react";

import { useAuth } from "@/entities/user";
import { cn } from "@/shared/lib";
import { resolveApiErrorMessage } from "@/shared/lib/api-errors";
import { useLocale } from "@/shared/lib/i18n";
import { reportUnexpectedError } from "@/shared/lib/sentry-report";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { Input, PasswordInput, PrimaryButtonContent } from "@/shared/ui";
import { EmailVerificationForm } from "@/widgets/email-verification";

import { validateAuthInput } from "./auth-validation";
import { inputLandingClass, primarySubmitClass } from "./constants";

type AuthFormProps = {
  initialMode?: "login" | "register";
  onSuccess: () => Promise<void> | void;
};

export const AuthForm = ({ initialMode = "login", onSuccess }: AuthFormProps) => {
  const { register, login } = useAuth();
  const { locale, t } = useLocale();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [step, setStep] = useState<"auth" | "verify">("auth");
  const [registeredEmail, setRegisteredEmail] = useState<null | string>(null);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<null | string>(null);
  const [verificationEmailSent, setVerificationEmailSent] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const submit = useCallback(async () => {
    setError(null);

    const normalizedEmail = email.trim();
    const normalizedDisplayName = displayName.trim();
    const validationKey = validateAuthInput(mode, normalizedEmail, password, passwordConfirm);

    if (validationKey) {
      setError(t(validationKey));

      return;
    }

    setIsLoading(true);
    trackUmamiEvent(mode === "login" ? "auth_login_submit" : "auth_register_submit");

    try {
      if (mode === "login") {
        await login({ email: normalizedEmail, password });
        trackUmamiEvent("auth_login_success");
        await onSuccess();
      } else {
        const result = await register({
          email: normalizedEmail,
          password,
          displayName: normalizedDisplayName || undefined,
        });

        trackUmamiEvent("auth_register_success");
        setRegisteredEmail(result.email);
        setVerificationEmailSent(result.verificationEmailSent);
        setStep("verify");
      }
    } catch (authError) {
      trackUmamiEvent(mode === "login" ? "auth_login_failed" : "auth_register_failed");
      reportUnexpectedError(authError, { feature: "auth", surface: "client", mode });
      setError(resolveApiErrorMessage(authError, { locale, t }, "authFailed"));
    } finally {
      setIsLoading(false);
    }
  }, [email, displayName, password, passwordConfirm, mode, locale, t, login, register, onSuccess]);

  const handleGoToLogin = useCallback(() => {
    setStep("auth");
    setMode("login");
    setError(null);
  }, []);

  const handleSelectLogin = useCallback(() => {
    setMode("login");
    setStep("auth");
    setPasswordConfirm("");
    setError(null);
    trackUmamiEvent("auth_tab_switch", { mode: "login" });
  }, []);

  const handleSelectRegister = useCallback(() => {
    setMode("register");
    setStep("auth");
    setPasswordConfirm("");
    setError(null);
    trackUmamiEvent("auth_tab_switch", { mode: "register" });
  }, []);

  const handleFormSubmit = useCallback(
    (event: React.SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
      void submit();
    },
    [submit],
  );

  const handleDisplayNameChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setDisplayName(event.target.value);
    setError(null);
  }, []);

  const handleEmailChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
    setError(null);
  }, []);

  const handlePasswordChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
    setError(null);
  }, []);

  const handlePasswordConfirmChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordConfirm(event.target.value);
    setError(null);
  }, []);

  if (step === "verify" && registeredEmail) {
    return (
      <EmailVerificationForm
        email={registeredEmail}
        emailInitiallySent={verificationEmailSent}
        onSignIn={handleGoToLogin}
        password={password}
      />
    );
  }

  return (
    <div className="text-[#00373e]">
      <div className="flex flex-col gap-2 text-center sm:text-left">
        <h2
          className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl"
          id="auth-form-title"
        >
          {mode === "login" ? t("login") : t("register")}
        </h2>
        <p className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
          {mode === "login" ? (
            <>
              <span className="block">{t("authLoginHintLine1")}</span>
              <span className="block">{t("authLoginHintLine2")}</span>
            </>
          ) : (
            <>
              <span className="block">{t("authRegisterHintLine1")}</span>
              <span className="block">{t("authRegisterHintLine2")}</span>
            </>
          )}
        </p>
      </div>

      <div
        aria-label={`${t("login")} / ${t("register")}`}
        className="mt-8 flex rounded-full bg-[#f4f4f2] p-1.5 ring-1 ring-[#00373e]/10"
        role="tablist"
      >
        <button
          aria-selected={mode === "login"}
          className={cn(
            "relative flex-1 rounded-full py-3 text-center text-[17px] font-semibold tracking-[0.4px] transition-colors duration-200 ease-out",
            mode === "login" ? "bg-[#00373e] text-white shadow-sm" : "text-[#00373e]/75 hover:text-[#00373e]",
          )}
          onClick={handleSelectLogin}
          role="tab"
          type="button"
        >
          {t("login")}
        </button>
        <button
          aria-selected={mode === "register"}
          className={cn(
            "relative flex-1 rounded-full py-3 text-center text-[17px] font-semibold tracking-[0.4px] transition-colors duration-200 ease-out",
            mode === "register" ? "bg-[#00373e] text-white shadow-sm" : "text-[#00373e]/75 hover:text-[#00373e]",
          )}
          onClick={handleSelectRegister}
          role="tab"
          type="button"
        >
          {t("register")}
        </button>
      </div>

      <form className="mt-8 flex flex-col gap-4" onSubmit={handleFormSubmit}>
        {mode === "register" ? (
          <Input
            autoComplete="name"
            className={inputLandingClass}
            onChange={handleDisplayNameChange}
            placeholder={t("displayName")}
            value={displayName}
          />
        ) : null}

        <Input
          autoComplete="email"
          className={inputLandingClass}
          onChange={handleEmailChange}
          placeholder={t("email")}
          type="email"
          value={email}
        />

        <PasswordInput
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className={inputLandingClass}
          minLength={8}
          name="password"
          onChange={handlePasswordChange}
          placeholder={t("password")}
          value={password}
        />

        {mode === "register" ? (
          <PasswordInput
            autoComplete="new-password"
            className={inputLandingClass}
            minLength={8}
            name="passwordConfirm"
            onChange={handlePasswordConfirmChange}
            placeholder={t("authPasswordConfirm")}
            value={passwordConfirm}
          />
        ) : null}

        {error ? (
          <div
            className="rounded-[20px] border border-red-500/25 bg-red-500/10 px-4 py-3 text-[15px] leading-snug tracking-[0.2px] text-red-950/90"
            role="alert"
          >
            <span className="whitespace-pre-wrap">{error}</span>
          </div>
        ) : null}

        <button aria-busy={isLoading || undefined} className={primarySubmitClass} disabled={isLoading} type="submit">
          <PrimaryButtonContent loading={isLoading}>
            {mode === "login" ? t("login") : t("register")}
          </PrimaryButtonContent>
        </button>
      </form>
    </div>
  );
};
