import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { formatTemplate } from "@/shared/lib/format-template";
import { cn } from "@/shared/lib/utils";
import { DialogDescription, DialogTitle } from "@/shared/ui/shadcn/dialog";

import { resolveAuthFormTitle } from "./auth-form-helpers";
import { type AuthStep } from "./auth-form-step";

const authTabClass = "flex-1 rounded-full px-4 py-2.5 text-[15px] font-semibold tracking-[0.2px] transition-colors";

type AuthFormHeaderProps = {
  email: string;
  mode: AuthIntent;
  step: AuthStep;
  updatedAccountName: string;
  onLoginTabClick: () => void;
  onRegisterTabClick: () => void;
};

export const AuthFormHeader = ({
  email,
  mode,
  onLoginTabClick,
  onRegisterTabClick,
  step,
  updatedAccountName,
}: AuthFormHeaderProps) => {
  return (
    <div className="flex flex-col gap-2 text-center sm:text-left">
      <DialogTitle className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl">
        {resolveAuthFormTitle(step, mode)}
      </DialogTitle>

      <DialogDescription className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
        <AuthFormHints email={email} mode={mode} step={step} updatedAccountName={updatedAccountName} />
      </DialogDescription>

      {step === "credentials" ? (
        <div className="mt-2 flex rounded-full bg-[#00373e]/8 p-1">
          <AuthModeTab active={mode === "login"} label="Sign in" onSelect={onLoginTabClick} />
          <AuthModeTab active={mode === "register"} label="Create account" onSelect={onRegisterTabClick} />
        </div>
      ) : null}
    </div>
  );
};

const AuthModeTab = ({ active, label, onSelect }: { active: boolean; label: string; onSelect: () => void }) => {
  return (
    <button
      className={cn(
        authTabClass,
        active ? "bg-white text-[#00373e] shadow-sm" : "text-[#00373e]/70 hover:text-[#00373e]",
      )}
      onClick={onSelect}
      type="button"
    >
      {label}
    </button>
  );
};

const AuthFormHints = ({
  email,
  mode,
  step,
  updatedAccountName,
}: {
  email: string;
  mode: AuthIntent;
  step: AuthStep;
  updatedAccountName: string;
}) => {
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
