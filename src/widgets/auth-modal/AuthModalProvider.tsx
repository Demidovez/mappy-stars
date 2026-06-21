"use client";

import { type ReactNode, useCallback, useRef, useState } from "react";

import { type AuthIntent } from "@/entities/user/auth/auth-types";

import { type AuthStep } from "./auth-form-step";
import { AuthModalContext, type AuthModalOptions } from "./auth-modal-context";
import { AuthModal } from "./AuthModal";
import { AuthOAuthReturnHandler } from "./AuthOAuthReturnHandler";

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [initialMode, setInitialMode] = useState<AuthIntent>("login");
  const [initialStep, setInitialStep] = useState<AuthStep>("credentials");
  const [initialError, setInitialError] = useState<null | string>(null);
  const onSuccessRef = useRef<(() => Promise<void> | void) | undefined>(undefined);

  const closeAuthModal = useCallback(() => {
    setOpen(false);
    onSuccessRef.current = undefined;
    setInitialError(null);
    setInitialStep("credentials");
  }, []);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    onSuccessRef.current = options?.onSuccess;
    setInitialMode(options?.initialMode ?? "login");
    setInitialStep(options?.initialStep ?? "credentials");
    setInitialError(options?.initialError ?? null);
    setFormKey((key) => key + 1);
    setOpen(true);
  }, []);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        closeAuthModal();
      }
    },
    [closeAuthModal],
  );

  const handleSuccess = useCallback(async () => {
    const onSuccess = onSuccessRef.current;

    closeAuthModal();

    if (onSuccess) {
      await onSuccess();
    }
  }, [closeAuthModal]);

  return (
    <AuthModalContext.Provider value={{ closeAuthModal, openAuthModal }}>
      {children}
      <AuthOAuthReturnHandler />
      <AuthModal
        initialError={initialError}
        initialMode={initialMode}
        initialStep={initialStep}
        key={formKey}
        onOpenChange={handleOpenChange}
        onSuccess={handleSuccess}
        open={open}
      />
    </AuthModalContext.Provider>
  );
};
