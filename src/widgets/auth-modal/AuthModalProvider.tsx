"use client";

import { type ReactNode, useCallback, useRef, useState } from "react";

import { type AuthIntent } from "@/entities/user/auth/auth-types";
import {
  type AuthPendingActionId,
  clearAuthPendingAction,
  consumeAndRunAuthPendingAction,
  readAuthPendingAction,
  runAuthPendingAction,
  writeAuthPendingAction,
} from "@/shared/lib/auth-pending-action";

import { type AuthStep } from "./auth-form-step";
import { AuthModalContext, type AuthModalOptions } from "./auth-modal-context";
import { isDeferredAuthStep, shouldDeferAuthPendingActions } from "./auth-pending-defer";
import { AuthModal } from "./AuthModal";
import { AuthOAuthReturnHandler } from "./AuthOAuthReturnHandler";
import { AuthPendingActionRunner } from "./AuthPendingActionRunner";

export const AuthModalProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [initialMode, setInitialMode] = useState<AuthIntent>("login");
  const [initialStep, setInitialStep] = useState<AuthStep>("credentials");
  const [initialError, setInitialError] = useState<null | string>(null);
  const [activeStep, setActiveStep] = useState<AuthStep>("credentials");
  const onSuccessRef = useRef<(() => Promise<void> | void) | undefined>(undefined);
  const deferredPendingActionRef = useRef<AuthPendingActionId | undefined>(undefined);

  const resetAuthModalUi = useCallback(() => {
    setOpen(false);
    onSuccessRef.current = undefined;
    deferredPendingActionRef.current = undefined;
    setInitialError(null);
    setInitialStep("credentials");
    setActiveStep("credentials");
  }, []);

  const dismissAuthModal = useCallback(async () => {
    const deferredPendingAction = deferredPendingActionRef.current;

    resetAuthModalUi();
    clearAuthPendingAction();

    if (deferredPendingAction) {
      await runAuthPendingAction(deferredPendingAction);
    }
  }, [resetAuthModalUi]);

  const closeAuthModal = useCallback(() => {
    void dismissAuthModal();
  }, [dismissAuthModal]);

  const openAuthModal = useCallback((options?: AuthModalOptions) => {
    onSuccessRef.current = options?.onSuccess;

    const nextStep = options?.initialStep ?? "credentials";
    const deferPending = isDeferredAuthStep(nextStep);

    if (options?.pendingAction) {
      if (deferPending) {
        deferredPendingActionRef.current = options.pendingAction;
        clearAuthPendingAction();
      } else {
        deferredPendingActionRef.current = undefined;
        writeAuthPendingAction(options.pendingAction);
      }
    } else {
      deferredPendingActionRef.current = undefined;
    }

    setInitialMode(options?.initialMode ?? "login");
    setInitialStep(nextStep);
    setActiveStep(nextStep);
    setInitialError(options?.initialError ?? null);
    setFormKey((key) => key + 1);
    setOpen(true);
  }, []);

  const handleActiveStepChange = useCallback((step: AuthStep) => {
    setActiveStep(step);

    if (!isDeferredAuthStep(step)) {
      return;
    }

    const storedPendingAction = readAuthPendingAction();

    if (storedPendingAction) {
      deferredPendingActionRef.current = storedPendingAction;
      clearAuthPendingAction();
    }
  }, []);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        void dismissAuthModal();
      }
    },
    [dismissAuthModal],
  );

  const handleSuccess = useCallback(async () => {
    const onSuccess = onSuccessRef.current;
    const deferredPendingAction = deferredPendingActionRef.current;

    resetAuthModalUi();

    if (onSuccess) {
      clearAuthPendingAction();
      await onSuccess();

      return;
    }

    if (deferredPendingAction) {
      await runAuthPendingAction(deferredPendingAction);

      return;
    }

    await consumeAndRunAuthPendingAction();
  }, [resetAuthModalUi]);

  const shouldDeferPendingActions = shouldDeferAuthPendingActions(open, activeStep);

  return (
    <AuthModalContext.Provider value={{ closeAuthModal, openAuthModal, shouldDeferPendingActions }}>
      {children}
      <AuthOAuthReturnHandler />
      <AuthPendingActionRunner />
      <AuthModal
        initialError={initialError}
        initialMode={initialMode}
        initialStep={initialStep}
        key={formKey}
        onOpenChange={handleOpenChange}
        onStepChange={handleActiveStepChange}
        onSuccess={handleSuccess}
        open={open}
      />
    </AuthModalContext.Provider>
  );
};
