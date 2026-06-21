"use client";

import { useCallback } from "react";

import { useLocale } from "@/shared/lib/i18n";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./shadcn/dialog";

const dialogShellClass =
  "max-w-[480px] gap-8 rounded-[36px] border-0 bg-white px-6 py-10 text-[#00373e] shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] ring-0 sm:rounded-[50px] sm:px-8 sm:py-12";

const cancelButtonClass =
  "inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e]/8 px-8 text-[17px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/12";

const signOutButtonClass =
  "inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-destructive/10 px-8 text-[17px] font-semibold tracking-[0.5px] text-destructive transition-colors duration-200 ease-out hover:bg-destructive/15";

type SignOutConfirmDialogProps = {
  open: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
};

export const SignOutConfirmDialog = ({ open, onOpenChange, onConfirm }: SignOutConfirmDialogProps) => {
  const { t } = useLocale();

  const handleCancel = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  const handleConfirm = useCallback(() => {
    onOpenChange(false);
    onConfirm();
  }, [onConfirm, onOpenChange]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className={dialogShellClass} showCloseButton={false}>
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl">
            {t("signOutConfirmTitle")}
          </DialogTitle>
          <DialogDescription className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
            {t("signOutConfirmDescription")}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button className={`${cancelButtonClass} flex-1`} onClick={handleCancel} type="button">
            {t("cancel")}
          </button>
          <button className={`${signOutButtonClass} flex-1`} onClick={handleConfirm} type="button">
            {t("signOut")}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
