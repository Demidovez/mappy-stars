"use client";

import { createContext, useContext } from "react";

import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { type AuthPendingActionId } from "@/shared/lib/auth-pending-action";

import { type AuthStep } from "./auth-form-step";

export type AuthModalOptions = {
  initialError?: string;
  initialMode?: AuthIntent;
  initialStep?: AuthStep;
  pendingAction?: AuthPendingActionId;
  onSuccess?: () => Promise<void> | void;
};

export type AuthModalContextValue = {
  shouldDeferPendingActions: boolean;
  closeAuthModal: () => void;
  openAuthModal: (options?: AuthModalOptions) => void;
};

export const AuthModalContext = createContext<AuthModalContextValue | null>(null);

export function useAuthModal(): AuthModalContextValue {
  const context = useContext(AuthModalContext);

  if (!context) {
    throw new Error("useAuthModal must be used within AuthModalProvider");
  }

  return context;
}
