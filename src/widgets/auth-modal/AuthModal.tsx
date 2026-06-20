"use client";

import { Dialog, DialogContent } from "@/shared/ui";

import { AuthForm } from "./AuthForm";

type AuthModalProps = {
  open: boolean;
  initialMode?: "login" | "register";
  onOpenChange: (open: boolean) => void;
  onSuccess: () => Promise<void> | void;
};

export const AuthModal = ({ open, initialMode, onOpenChange, onSuccess }: AuthModalProps) => {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="max-h-[90dvh] max-w-[480px] overflow-y-auto rounded-[36px] border-[#00373e]/10 bg-white px-5 py-10 shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] sm:rounded-[50px] sm:px-8 sm:py-12"
        showCloseButton
      >
        <AuthForm initialMode={initialMode} onSuccess={onSuccess} />
      </DialogContent>
    </Dialog>
  );
};
