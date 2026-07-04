import { Loader2Icon } from "lucide-react";

import { cn } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

import { checkoutPassiveClass, dialogShellClass, secondaryButtonClass } from "./buy-credits-modal-constants";
import { BuyCreditsTierList } from "./BuyCreditsTierList";
import { useBuyCreditsModal } from "./useBuyCreditsModal";

interface BuyCreditsModalProps {
  open: boolean;
  /** When opened because a download was blocked by an empty balance. */
  insufficient?: boolean;
  onOpenChange: (open: boolean) => void;
}

export const BuyCreditsModal = ({ open, onOpenChange, insufficient = false }: BuyCreditsModalProps) => {
  const {
    checkoutActive,
    checkoutInProgress,
    description,
    handleBackdropPointerDown,
    handleBuyTopup,
    handleCancel,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    handleTierSelect,
    packSavings,
    pricing,
    selectedTier,
    selectedTierIndex,
    title,
    topupOptions,
  } = useBuyCreditsModal({ insufficient, onOpenChange, open });

  return (
    <Dialog modal={false} onOpenChange={handleDialogOpenChange} open={open}>
      <DialogContent
        className={cn(dialogShellClass, checkoutActive && checkoutPassiveClass)}
        onBackdropPointerDown={handleBackdropPointerDown}
        onEscapeKeyDown={handleEscapeKeyDown}
        onInteractOutside={handleInteractOutside}
        persistentBackdrop
        showCloseButton={false}
        showOverlay={false}
      >
        <DialogHeader className="gap-4 text-center sm:text-left">
          <DialogTitle className="text-balance text-3xl font-bold leading-tight tracking-[0.5px] text-[#00373e] sm:text-4xl">
            {title}
          </DialogTitle>
          <DialogDescription className="text-balance whitespace-pre-line text-[17px] font-normal leading-snug tracking-[0.3px] text-[#00373e]/85">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="mx-auto flex w-full max-w-[420px] flex-col gap-6">
          {pricing && selectedTier ? (
            <BuyCreditsTierList
              checkoutInProgress={checkoutInProgress}
              onTierSelect={handleTierSelect}
              packSavings={packSavings}
              selectedTierIndex={selectedTierIndex}
              topupOptions={topupOptions}
            />
          ) : (
            <div aria-busy="true" className="flex justify-center py-1">
              <Loader2Icon aria-hidden className="size-6 animate-spin text-[#00373e]/50" />
            </div>
          )}

          <DialogFooter className="mx-auto flex w-full max-w-[420px] flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              className={`${secondaryButtonClass} flex-1`}
              disabled={checkoutInProgress}
              onClick={handleCancel}
              type="button"
            >
              Cancel
            </button>
            <PrimaryButton
              className="min-w-0! w-full flex-1 text-[17px]!"
              disabled={!pricing || !selectedTier || checkoutInProgress}
              loading={checkoutInProgress}
              onClick={handleBuyTopup}
              type="button"
            >
              Buy credits
            </PrimaryButton>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
