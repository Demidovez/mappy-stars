import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { cn } from "@/shared/lib/utils";
import { DialogDescription, DialogTitle } from "@/shared/ui/shadcn/dialog";

import { resolveAuthFormTitle } from "./auth-form-helpers";
import { type AuthFormTranslate, type AuthStep } from "./auth-form-step";

const authTabClass = "flex-1 rounded-full px-4 py-2.5 text-[15px] font-semibold tracking-[0.2px] transition-colors";

type AuthFormHeaderProps = {
  email: string;
  mode: AuthIntent;
  step: AuthStep;
  t: AuthFormTranslate;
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
  t,
  updatedAccountName,
}: AuthFormHeaderProps) => {
  return (
    <div className="flex flex-col gap-2 text-center sm:text-left">
      <DialogTitle className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl">
        {resolveAuthFormTitle(step, mode, t)}
      </DialogTitle>

      <DialogDescription className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
        <AuthFormHints email={email} mode={mode} step={step} t={t} updatedAccountName={updatedAccountName} />
      </DialogDescription>

      {step === "credentials" ? (
        <div className="mt-2 flex rounded-full bg-[#00373e]/8 p-1">
          <AuthModeTab active={mode === "login"} label={t("authTabLogin")} onSelect={onLoginTabClick} />
          <AuthModeTab active={mode === "register"} label={t("authTabRegister")} onSelect={onRegisterTabClick} />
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
  t,
  updatedAccountName,
}: {
  email: string;
  mode: AuthIntent;
  step: AuthStep;
  t: AuthFormTranslate;
  updatedAccountName: string;
}) => {
  if (step === "credentials") {
    if (mode === "register") {
      return (
        <>
          <span className="block">{t("authRegisterHintLine1")}</span>
          <span className="block">{t("authRegisterHintLine2")}</span>
        </>
      );
    }

    return (
      <>
        <span className="block">{t("authLoginHintLine1")}</span>
        <span className="block">{t("authLoginHintLine2")}</span>
      </>
    );
  }

  if (step === "otp") {
    return (
      <>
        <span className="block">{t("authOtpHintLine1", { email })}</span>
        <span className="block">
          {mode === "register" ? t("authOtpHintLine2Register") : t("authOtpHintLine2Login")}
        </span>
      </>
    );
  }

  if (step === "profileName") {
    return (
      <>
        <span className="block">{t("authProfileHintLine1")}</span>
        <span className="block">{t("authProfileHintLine2")}</span>
      </>
    );
  }

  return <span className="block">{t("authExistingAccountBody", { name: updatedAccountName })}</span>;
};
