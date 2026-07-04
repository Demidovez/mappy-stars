import { useCallback } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { purchaseCheckout } from "@/shared/api";
import { useCheckoutDialogLifecycle } from "@/shared/hooks/useCheckoutDialogLifecycle";
import { userHasPlusPlan } from "@/shared/lib/billing-tier";
import { reportCheckoutFailure } from "@/shared/lib/checkout-errors";
import { trackUmamiEvent } from "@/shared/lib/umami";

type UsePlusUpgradeDialogOptions = {
  open: boolean;
  source?: string;
  onOpenChange: (open: boolean) => void;
};

export function usePlusUpgradeDialog({ open, onOpenChange, source }: UsePlusUpgradeDialogOptions) {
  const { getSessionSync } = useAuth();

  const {
    checkoutActive,
    checkoutInProgress,
    closeDialog,
    handleBackdropPointerDown,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    runCheckout,
  } = useCheckoutDialogLifecycle({ onOpenChange, open });

  const handleUpgrade = useCallback(async () => {
    if (checkoutInProgress) {
      return;
    }

    const activeSession = getSessionSync();

    if (!activeSession) {
      toast.error("Something went wrong. Please try again.");

      return;
    }

    if (userHasPlusPlan(activeSession.user.subscriptionTier)) {
      closeDialog();

      return;
    }

    trackUmamiEvent("checkout_start", { kind: "plus_plan", source });

    await runCheckout({
      purchase: () => purchaseCheckout({ kind: "plus_plan" }),
      onOverlay: () => trackUmamiEvent("checkout_overlay", { kind: "plus_plan", source }),
      onComplete: () => trackUmamiEvent("checkout_complete", { kind: "plus_plan", source }),
      onFailure: (error) => {
        trackUmamiEvent("checkout_failed", { kind: "plus_plan", source });
        reportCheckoutFailure(error, { kind: "plus_plan" });
      },
    });
  }, [checkoutInProgress, closeDialog, getSessionSync, runCheckout, source]);

  const handleUpgradeClick = useCallback(() => {
    void handleUpgrade();
  }, [handleUpgrade]);

  return {
    checkoutActive,
    checkoutInProgress,
    handleBackdropPointerDown,
    handleClose: closeDialog,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    handleUpgradeClick,
  };
}
