import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { formatTemplate } from "@/shared/lib/format-template";

import { type AuthStep } from "./auth-form-step";

type AuthFormHintsProps = {
  email: string;
  mode: AuthIntent;
  step: AuthStep;
  updatedAccountName: string;
};

export const AuthFormHints = ({ email, mode, step, updatedAccountName }: AuthFormHintsProps) => {
  if (step === "credentials") {
    if (mode === "register") {
      return (
        <>
          <span className="block">Enter your name and email to get started.</span>
          <span className="block">We’ll send a 6-digit code to confirm your email.</span>
        </>
      );
    }

    return (
      <>
        <span className="block">Enter your email — we’ll send a sign-in code.</span>
        <span className="block">Save projects and export posters.</span>
      </>
    );
  }

  if (step === "otp") {
    return (
      <>
        <span className="block">{formatTemplate("We sent a 6-digit code to {{email}}.", { email })}</span>
        <span className="block">
          {mode === "register" ? "Enter it below to finish creating your account." : "Enter it below to sign in."}
        </span>
      </>
    );
  }

  if (step === "profileName") {
    return (
      <>
        <span className="block">Add your first and last name so we can personalize your account.</span>
        <span className="block">You can change this later in settings.</span>
      </>
    );
  }

  return (
    <span className="block">
      {formatTemplate("This email already had an account. We signed you in and updated your name to {{name}}.", {
        name: updatedAccountName,
      })}
    </span>
  );
};
