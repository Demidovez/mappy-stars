"use client";

import { createContext, useContext } from "react";

import { type AuthIntent } from "@/entities/user/auth/auth-types";

export type AuthModalOptions = {
  initialMode?: AuthIntent;
  onSuccess?: () => Promise<void> | void;
};

export type AuthModalContextValue = {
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
