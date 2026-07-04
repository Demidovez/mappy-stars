import { type AuthIntent } from "@/entities/user/auth/auth-types";

import { type AuthStep } from "./auth-form-step";

export function resolveAuthFormTitle(step: AuthStep, mode: AuthIntent): string {
  if (step === "profileName") {
    return "What's your name?";
  }

  if (step === "existingAccountNotice") {
    return "Welcome back";
  }

  if (step === "otp") {
    return mode === "register" ? "Confirm your email" : "Enter your code";
  }

  return mode === "register" ? "Create account" : "Sign in";
}

export function resolveAuthFormSubmitLabel(step: AuthStep): string {
  if (step === "profileName") {
    return "Save and continue";
  }

  if (step === "existingAccountNotice") {
    return "Continue";
  }

  if (step === "otp") {
    return "Continue";
  }

  return "Send code";
}
