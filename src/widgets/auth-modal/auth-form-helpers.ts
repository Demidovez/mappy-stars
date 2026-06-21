import { type AuthIntent } from "@/entities/user/auth/auth-types";

import { type AuthFormTranslate, type AuthStep } from "./auth-form-step";

export function resolveAuthFormTitle(step: AuthStep, mode: AuthIntent, t: AuthFormTranslate): string {
  if (step === "profileName") {
    return t("authProfileTitle");
  }

  if (step === "existingAccountNotice") {
    return t("authExistingAccountTitle");
  }

  if (step === "otp") {
    return mode === "register" ? t("authOtpTitleRegister") : t("authOtpTitleLogin");
  }

  return mode === "register" ? t("authRegisterTitle") : t("authLoginTitle");
}

export function resolveAuthFormSubmitLabel(step: AuthStep, t: AuthFormTranslate): string {
  if (step === "profileName") {
    return t("authProfileSave");
  }

  if (step === "existingAccountNotice") {
    return t("authExistingAccountContinue");
  }

  if (step === "otp") {
    return t("authContinue");
  }

  return t("authSendCode");
}
