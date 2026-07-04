import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { type CheckoutResponse } from "@/shared/api";
import { useFreemiusCheckout } from "@/shared/hooks/useFreemiusCheckout";
import { toSubscriptionTier } from "@/shared/lib/billing-tier";
import { resolveCheckoutFailureMessage, resolveCheckoutFailureToast } from "@/shared/lib/checkout-errors";
import { isFreemiusCheckoutTarget } from "@/shared/lib/freemius-checkout-dom";

const CHECKOUT_SUCCESS_TITLE = "Thanks for your purchase!";
const CHECKOUT_SUCCESS_DESCRIPTION = "Your credits have been added to your account.";
/** Ignore outside clicks right after open (e.g. the dropdown item that triggered the dialog). */
const OPEN_DISMISS_GUARD_MS = 400;

type UseCheckoutDialogLifecycleOptions = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Per-run tracking hooks. The lifecycle owns the state transitions, success toast, and
 * profile refresh; the caller supplies its own analytics payload (kind/source/credits)
 * and the actual checkout request.
 */
type RunCheckoutHandlers = {
  /** Starts the purchase (the caller builds the `purchaseCheckout` arguments). */
  purchase: () => Promise<CheckoutResponse>;
  /** Fires when the purchase completes (both overlay and direct paths). */
  onComplete?: () => void;
  /** Fires on failure, before the shared error toast (track + report here). */
  onFailure?: (error: unknown) => void;
  /** Fires once the overlay path is taken (before the overlay opens). */
  onOverlay?: () => void;
};

/**
 * Owns the shared checkout-dialog state machine used by both the Plus upgrade dialog and
 * the buy-credits modal: the pending/confirming/overlay flags, the suppress-close and
 * open-dismiss guards that stop a stray click from dismissing an in-flight purchase, and
 * the overlay/direct/failure run flow. Extracted so a fix to any of this guard logic —
 * which protects real purchases — lands in one place instead of drifting between two copies.
 */
export function useCheckoutDialogLifecycle({ open, onOpenChange }: UseCheckoutDialogLifecycleOptions) {
  const { refreshProfile, applyBillingSnapshot } = useAuth();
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

  // Reset the run flags whenever the dialog transitions to open, so a previous run's
  // state can't leak into a freshly opened dialog.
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

  const runCheckout = useCallback(
    async ({ purchase, onOverlay, onComplete, onFailure }: RunCheckoutHandlers) => {
      setPending(true);

      try {
        const result = await purchase();

        if (result.status === "overlay") {
          onOverlay?.();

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
                  onComplete?.();
                  await refreshProfile();
                },
              },
            );

            if (checkoutResult.purchaseCompleted) {
              toast.success(CHECKOUT_SUCCESS_TITLE, { description: CHECKOUT_SUCCESS_DESCRIPTION });
              closeDialog();
            }
          } finally {
            suppressCloseRef.current = false;
            setCheckoutActive(false);
            setConfirmingPurchase(false);
          }

          return;
        }

        onComplete?.();
        applyBillingSnapshot({
          credits: result.credits,
          subscriptionTier: toSubscriptionTier(result.currentTier),
        });
        toast.success(CHECKOUT_SUCCESS_TITLE, { description: CHECKOUT_SUCCESS_DESCRIPTION });
        await refreshProfile();
        closeDialog();
      } catch (error) {
        onFailure?.(error);

        toast.error(resolveCheckoutFailureMessage(error), {
          description: resolveCheckoutFailureToast(error).description,
        });
      } finally {
        setPending(false);
      }
    },
    [applyBillingSnapshot, closeDialog, openFreemiusCheckout, refreshProfile],
  );

  return {
    checkoutActive,
    checkoutInProgress,
    closeDialog,
    handleBackdropPointerDown,
    handleDialogOpenChange,
    handleEscapeKeyDown,
    handleInteractOutside,
    runCheckout,
  };
}
