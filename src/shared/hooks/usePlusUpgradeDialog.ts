import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { purchaseCheckout } from "@/shared/api";
import { useFreemiusCheckout } from "@/shared/hooks/useFreemiusCheckout";
import { toSubscriptionTier, userHasPlusPlan } from "@/shared/lib/billing-tier";
import {
  reportCheckoutFailure,
  resolveCheckoutFailureMessage,
  resolveCheckoutFailureToast,
} from "@/shared/lib/checkout-errors";
import { isFreemiusCheckoutTarget } from "@/shared/lib/freemius-checkout-dom";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { OPEN_DISMISS_GUARD_MS } from "@/widgets/editor/ui/buy-credits-modal-constants";

type UsePlusUpgradeDialogOptions = {
  open: boolean;
  source?: string;
  onOpenChange: (open: boolean) => void;
};

export function usePlusUpgradeDialog({ open, onOpenChange, source }: UsePlusUpgradeDialogOptions) {
  const { locale, t } = useLocale();
  const { refreshProfile, getSessionSync, applyBillingSnapshot } = useAuth();
  const { openFreemiusCheckout } = useFreemiusCheckout();
  const [pending, setPending] = useState(false);
  const [confirmingPurchase, setConfirmingPurchase] = useState(false);
  const [checkoutActive, setCheckoutActive] = useState(false);
  const suppressCloseRef = useRef(false);
  const openedAtRef = useRef(0);
  const [prevOpen, setPrevOpen] = useState(open);

  const isOpeningDismissGuarded = useCallback(() => {
    return Date.now() - openedAtRef.current < OPEN_DISMISS_GUARD_MS;
  }, []);

  if (open !== prevOpen) {
    setPrevOpen(open);

    if (open) {
      setCheckoutActive(false);
      setConfirmingPurchase(false);
      setPending(false);
    }
  }

  const checkoutInProgress = pending || checkoutActive || confirmingPurchase;

  useEffect(() => {
    if (!open) {
      suppressCloseRef.current = false;
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    openedAtRef.current = Date.now();
  }, [open]);

  const closeDialog = useCallback(() => {
    suppressCloseRef.current = false;
    setCheckoutActive(false);
    setConfirmingPurchase(false);
    setPending(false);
    onOpenChange(false);
  }, [onOpenChange]);

  const handleDialogOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen && isOpeningDismissGuarded()) {
        return;
      }

      if (!nextOpen && (checkoutActive || confirmingPurchase || suppressCloseRef.current)) {
        return;
      }

      if (!nextOpen) {
        suppressCloseRef.current = false;
        setCheckoutActive(false);
        setConfirmingPurchase(false);
        setPending(false);
      }

      onOpenChange(nextOpen);
    },
    [checkoutActive, confirmingPurchase, isOpeningDismissGuarded, onOpenChange],
  );

  const handleClose = useCallback(() => {
    closeDialog();
  }, [closeDialog]);

  const handleUpgrade = useCallback(async () => {
    if (checkoutInProgress) {
      return;
    }

    const activeSession = getSessionSync();

    if (!activeSession) {
      toast.error(t("buyCreditsError"));

      return;
    }

    if (userHasPlusPlan(activeSession.user.subscriptionTier)) {
      closeDialog();

      return;
    }

    setPending(true);
    trackUmamiEvent("checkout_start", { kind: "plus_plan", source });

    try {
      const result = await purchaseCheckout({ kind: "plus_plan" });

      if (result.status === "overlay") {
        trackUmamiEvent("checkout_overlay", { kind: "plus_plan", source });

        suppressCloseRef.current = true;
        setCheckoutActive(true);

        try {
          const checkoutResult = await openFreemiusCheckout(
            {
              checkoutOptions: result.checkoutOptions,
              freemiusClient: result.freemiusClient,
            },
            {
              showReturnToast: false,
              onOverlayOpen: () => {
                setPending(false);
              },
              onPurchaseStarted: () => {
                setPending(false);
                setConfirmingPurchase(true);
              },
              onComplete: async () => {
                trackUmamiEvent("checkout_complete", { kind: "plus_plan", source });
                await refreshProfile();
              },
            },
          );

          if (checkoutResult.purchaseCompleted) {
            toast.success(t("buyCreditsThanksTitle"), { description: t("buyCreditsThanksDescription") });
            closeDialog();
          }
        } finally {
          suppressCloseRef.current = false;
          setCheckoutActive(false);
          setConfirmingPurchase(false);
        }

        return;
      }

      trackUmamiEvent("checkout_complete", { kind: "plus_plan", source });
      applyBillingSnapshot({
        credits: result.credits,
        subscriptionTier: toSubscriptionTier(result.currentTier),
      });
      toast.success(t("buyCreditsThanksTitle"), { description: t("buyCreditsThanksDescription") });
      await refreshProfile();
      closeDialog();
    } catch (err) {
      trackUmamiEvent("checkout_failed", { kind: "plus_plan", source });
      reportCheckoutFailure(err, { kind: "plus_plan" });

      toast.error(resolveCheckoutFailureMessage(err, { locale, t }), {
        description: resolveCheckoutFailureToast(err, { locale, t }).description,
      });
    } finally {
      setPending(false);
    }
  }, [
    applyBillingSnapshot,
    checkoutInProgress,
    closeDialog,
    getSessionSync,
    locale,
    openFreemiusCheckout,
    refreshProfile,
    source,
    t,
  ]);

  const shouldBlockDismiss = checkoutInProgress;

  const handleInteractOutside = useCallback(
    (event: Event) => {
      if (isOpeningDismissGuarded()) {
        event.preventDefault();

        return;
      }

      if (isFreemiusCheckoutTarget(event.target)) {
        event.preventDefault();

        return;
      }

      if (shouldBlockDismiss) {
        event.preventDefault();
      }
    },
    [isOpeningDismissGuarded, shouldBlockDismiss],
  );

  const handleEscapeKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (shouldBlockDismiss) {
        event.preventDefault();
      }
    },
    [shouldBlockDismiss],
  );

  const handleBackdropPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (isOpeningDismissGuarded()) {
        return;
      }

      if (isFreemiusCheckoutTarget(event.target)) {
        return;
      }

      if (shouldBlockDismiss) {
        return;
      }

      closeDialog();
    },
    [closeDialog, isOpeningDismissGuarded, shouldBlockDismiss],
  );

  const handleUpgradeClick = useCallback(() => {
    void handleUpgrade();
  }, [handleUpgrade]);

  return {
    checkoutActive,
    checkoutInProgress,
    handleBackdropPointerDown,
    handleClose,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    handleUpgradeClick,
  };
}
