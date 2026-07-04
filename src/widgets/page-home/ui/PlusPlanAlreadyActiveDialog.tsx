"use client";

import { useCallback } from "react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";

import { PrimaryButton } from "./PrimaryButton";

const secondaryButtonClass =
  "inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e]/8 px-8 text-[17px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/12";

type PlusPlanAlreadyActiveDialogProps = {
  open: boolean;
  onBuyCredits: () => void;
  onOpenChange: (open: boolean) => void;
};

export const PlusPlanAlreadyActiveDialog = ({ open, onOpenChange, onBuyCredits }: PlusPlanAlreadyActiveDialogProps) => {
  const handleBuyCredits = useCallback(() => {
    onOpenChange(false);
    onBuyCredits();
  }, [onBuyCredits, onOpenChange]);

  const handleCancel = useCallback(() => {
    onOpenChange(false);
  }, [onOpenChange]);

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent
        className="max-w-[480px] gap-8 rounded-[36px] border-0 bg-white px-6 py-10 text-[#00373e] shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] ring-0 sm:rounded-[50px] sm:px-8 sm:py-12"
        showCloseButton={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl">
            You already have Plus Plan
          </DialogTitle>
          <DialogDescription className="text-balance text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
            Plus is a one-time upgrade — you already have it on your account. Need more credits for downloads or
            extended features? Top up your balance anytime.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
          <button className={`${secondaryButtonClass} flex-1`} onClick={handleCancel} type="button">
            Cancel
          </button>
          <PrimaryButton className="min-w-0! w-full flex-1 text-[17px]!" onClick={handleBuyCredits} type="button">
            Buy credits
          </PrimaryButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
