import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { formatTemplate } from "@/shared/lib/format-template";
import { Input } from "@/shared/ui";

import { type AuthStep } from "./auth-form-step";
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
}: AuthFormFieldsProps) => {
  if (step === "credentials" && mode === "register") {
    return (
      <>
        <Input
          aria-label="First name"
          autoComplete="given-name"
          className={inputLandingClass}
          onChange={onFirstNameChange}
          placeholder="First name"
          value={firstName}
        />

        <Input
          aria-label="Last name"
          autoComplete="family-name"
          className={inputLandingClass}
          onChange={onLastNameChange}
          placeholder="Last name"
          value={lastName}
        />

        <Input
          aria-label="Email"
          autoComplete="email"
          className={inputLandingClass}
          onChange={onEmailChange}
          placeholder="Email"
          type="email"
          value={email}
        />
      </>
    );
  }

  if (step === "credentials") {
    return (
      <Input
        aria-label="Email"
        autoComplete="email"
        className={inputLandingClass}
        onChange={onEmailChange}
        placeholder="Email"
        type="email"
        value={email}
      />
    );
  }

  if (step === "otp") {
    return (
      <>
        <OtpDigitInput ariaLabel="6-digit code" onChange={onOtpChange} onComplete={onOtpComplete} value={otp} />

        <div className="flex flex-col items-center gap-2 text-[15px] tracking-[0.2px] text-[#00373e]/75">
          <button
            className="font-semibold text-[#00373e] underline-offset-2 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
            disabled={resendCooldown > 0 || isResending}
            onClick={onResendClick}
            type="button"
          >
            {resendCooldown > 0
              ? formatTemplate("Resend available in {{seconds}} s", { seconds: String(resendCooldown) })
              : "Resend code"}
          </button>

          <button
            className="text-[#00373e]/70 underline-offset-2 hover:underline"
            onClick={onBackToCredentials}
            type="button"
          >
            Use a different email
          </button>
        </div>
      </>
    );
  }

  if (step === "profileName") {
    return (
      <>
        <Input
          aria-label="First name"
          autoComplete="given-name"
          className={inputLandingClass}
          onChange={onFirstNameChange}
          placeholder="First name"
          value={firstName}
        />

        <Input
          aria-label="Last name"
          autoComplete="family-name"
          className={inputLandingClass}
          onChange={onLastNameChange}
          placeholder="Last name"
          value={lastName}
        />
      </>
    );
  }

  return null;
};
