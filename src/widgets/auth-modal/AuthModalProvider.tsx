"use client";

import { type ReactNode, useCallback, useRef, useState } from "react";

import { type AuthIntent } from "@/entities/user/auth/auth-types";

import { AuthModalContext, type AuthModalOptions } from "./auth-modal-context";
import { AuthModal } from "./AuthModal";

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [initialMode, setInitialMode] = useState<AuthIntent>("login");
  const onSuccessRef = useRef<(() => Promise<void> | void) | undefined>(undefined);

  const closeAuthModal = useCallback(() => {
    setOpen(false);
    onSuccessRef.current = undefined;
  }, []);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    onSuccessRef.current = options?.onSuccess;
    setInitialMode(options?.initialMode ?? "login");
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
      <AuthModal
        initialMode={initialMode}
        key={formKey}
        onOpenChange={handleOpenChange}
        onSuccess={handleSuccess}
        open={open}
      />
    </AuthModalContext.Provider>
  );
};
