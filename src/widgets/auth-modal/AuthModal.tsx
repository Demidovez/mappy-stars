"use client";

import { type AuthIntent } from "@/entities/user/auth/auth-types";
import { Dialog, DialogContent } from "@/shared/ui";

import { type AuthStep } from "./auth-form-step";
import { AuthForm } from "./AuthForm";

type AuthModalProps = {
  initialError: null | string;
  initialMode: AuthIntent;
  initialStep: AuthStep;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStepChange: (step: AuthStep) => void;
  onSuccess: () => Promise<void> | void;
};

export const AuthModal = ({
  initialError,
  initialMode,
  initialStep,
  onOpenChange,
  onStepChange,
  onSuccess,
  open,
}: AuthModalProps) => {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="max-h-[90dvh] max-w-[480px] overflow-y-auto rounded-[36px] bg-white px-5 py-10 shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] sm:rounded-[50px] sm:px-8 sm:py-12"
        showCloseButton
      >
        <AuthForm
          initialError={initialError}
          initialMode={initialMode}
          initialStep={initialStep}
          onStepChange={onStepChange}
          onSuccess={onSuccess}
        />
      </DialogContent>
    </Dialog>
  );
};
