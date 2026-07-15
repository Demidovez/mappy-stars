import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { DialogDescription, DialogTitle } from "@/shared/ui/shadcn/dialog";

import { resolveAuthFormTitle } from "./auth-form-helpers";
import { type AuthStep } from "./auth-form-step";
import { AuthFormHints } from "./AuthFormHints";
import { AuthModeTab } from "./AuthModeTab";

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
