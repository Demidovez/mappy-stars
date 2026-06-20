"use client";

import { type ReactNode, useCallback, useRef, useState } from "react";

import { AuthModalContext, type AuthModalOptions } from "./auth-modal-context";
import { AuthModal } from "./AuthModal";

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [initialMode, setInitialMode] = useState<"login" | "register" | undefined>(undefined);
  const onSuccessRef = useRef<(() => Promise<void> | void) | undefined>(undefined);

  const closeAuthModal = useCallback(() => {
    setOpen(false);
    onSuccessRef.current = undefined;
    setInitialMode(undefined);
  }, []);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    onSuccessRef.current = options?.onSuccess;
    setInitialMode(options?.initialMode);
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
    <AuthModalContext.Provider value={{ openAuthModal, closeAuthModal }}>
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
