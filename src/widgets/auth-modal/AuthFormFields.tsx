import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { Input } from "@/shared/ui";

import { type AuthFormTranslate, type AuthStep } from "./auth-form-step";
import { inputLandingClass } from "./constants";
import { OtpDigitInput } from "./OtpDigitInput";

type AuthFormFieldsProps = {
  email: string;
  firstName: string;
  isResending: boolean;
  lastName: string;
  mode: AuthIntent;
  otp: string;
  resendCooldown: number;
  step: AuthStep;
  t: AuthFormTranslate;
  onBackToCredentials: () => void;
  onEmailChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onFirstNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onLastNameChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOtpChange: (nextOtp: string) => void;
  onOtpComplete: (code: string) => void;
  onResendClick: () => void;
};

export const AuthFormFields = ({
  email,
  firstName,
  isResending,
  lastName,
  mode,
  onBackToCredentials,
  onEmailChange,
  onFirstNameChange,
  onLastNameChange,
  onOtpChange,
  onOtpComplete,
  onResendClick,
  otp,
  resendCooldown,
  step,
  t,
}: AuthFormFieldsProps) => {
  if (step === "credentials" && mode === "register") {
    return (
      <>
        <Input
          autoComplete="given-name"
          className={inputLandingClass}
          onChange={onFirstNameChange}
          placeholder={t("firstName")}
          value={firstName}
        />

        <Input
          autoComplete="family-name"
          className={inputLandingClass}
          onChange={onLastNameChange}
          placeholder={t("lastName")}
          value={lastName}
        />

        <Input
          autoComplete="email"
          className={inputLandingClass}
          onChange={onEmailChange}
          placeholder={t("email")}
          type="email"
          value={email}
        />
      </>
    );
  }

  if (step === "credentials") {
    return (
      <Input
        autoComplete="email"
        className={inputLandingClass}
        onChange={onEmailChange}
        placeholder={t("email")}
        type="email"
        value={email}
      />
    );
  }

  if (step === "otp") {
    return (
      <>
        <OtpDigitInput ariaLabel={t("authOtpCode")} onChange={onOtpChange} onComplete={onOtpComplete} value={otp} />

        <div className="flex flex-col items-center gap-2 text-[15px] tracking-[0.2px] text-[#00373e]/75">
          <button
            className="font-semibold text-[#00373e] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            disabled={resendCooldown > 0 || isResending}
            onClick={onResendClick}
            type="button"
          >
            {resendCooldown > 0 ? t("authOtpResendCooldown", { seconds: String(resendCooldown) }) : t("authOtpResend")}
          </button>

          <button
            className="text-[#00373e]/70 underline-offset-2 hover:underline"
            onClick={onBackToCredentials}
            type="button"
          >
            {t("authOtpChangeEmail")}
          </button>
        </div>
      </>
    );
  }

  if (step === "profileName") {
    return (
      <>
        <Input
          autoComplete="given-name"
          className={inputLandingClass}
          onChange={onFirstNameChange}
          placeholder={t("firstName")}
          value={firstName}
        />

        <Input
          autoComplete="family-name"
          className={inputLandingClass}
          onChange={onLastNameChange}
          placeholder={t("lastName")}
          value={lastName}
        />
      </>
    );
  }

  return null;
};
