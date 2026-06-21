import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/entities/user";
import { type CreditsPricing, getBillingState, purchaseCheckout, type TopupPricingOption } from "@/shared/api";
import { useFreemiusCheckout } from "@/shared/hooks/useFreemiusCheckout";
import { toSubscriptionTier } from "@/shared/lib/billing-tier";
import {
  reportCheckoutFailure,
  resolveCheckoutFailureMessage,
  resolveCheckoutFailureToast,
} from "@/shared/lib/checkout-errors";
import { isFreemiusCheckoutTarget } from "@/shared/lib/freemius-checkout-dom";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";

import { OPEN_DISMISS_GUARD_MS } from "./buy-credits-modal-constants";
import { computeTopupPackSavings, resolveTopupOptions } from "./buy-credits-topup-pricing";

type UseBuyCreditsModalOptions = {
  open: boolean;
  insufficient?: boolean;
  onOpenChange: (open: boolean) => void;
};

export function useBuyCreditsModal({ open, onOpenChange, insufficient = false }: UseBuyCreditsModalOptions) {
  const { locale, t } = useLocale();
  const { refreshProfile, applyBillingSnapshot } = useAuth();
  const { openFreemiusCheckout } = useFreemiusCheckout();
  const [pricing, setPricing] = useState<CreditsPricing | null>(null);
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [pending, setPending] = useState(false);
  const [confirmingPurchase, setConfirmingPurchase] = useState(false);
  const [checkoutActive, setCheckoutActive] = useState(false);
  const suppressCloseRef = useRef(false);
  const openedAtRef = useRef(0);
  const [prevOpen, setPrevOpen] = useState(open);
  const topupOptions = useMemo(() => (pricing ? resolveTopupOptions(pricing) : []), [pricing]);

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

  const packSavings = useMemo(() => computeTopupPackSavings(topupOptions), [topupOptions]);
  const selectedTier: TopupPricingOption | undefined = topupOptions[selectedTierIndex] ?? topupOptions[0];
  const checkoutInProgress = pending || checkoutActive || confirmingPurchase;

  useEffect(() => {
    if (!open) {
      suppressCloseRef.current = false;

      return;
    }

    openedAtRef.current = Date.now();
    trackUmamiEvent("buy_credits_open", { reason: insufficient ? "insufficient" : "manual" });

    let cancelled = false;

    void getBillingState()
      .then((state) => {
        if (!cancelled) {
          setPricing(state.pricing);
          setSelectedTierIndex(0);
        }
      })
      .catch(() => {
        /* keep modal usable even if pricing fetch fails */
      });

    return () => {
      cancelled = true;
    };
  }, [insufficient, open]);

  const closeModal = useCallback(() => {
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

  const handleCancel = useCallback(() => {
    closeModal();
  }, [closeModal]);

  const handleTierSelect = useCallback((event: React.MouseEvent<HTMLButtonElement>) => {
    const index = Number(event.currentTarget.dataset.tierIndex);

    if (!Number.isFinite(index)) {
      return;
    }

    const credits = Number(event.currentTarget.dataset.tierCredits);
    const pricingId = event.currentTarget.dataset.tierPricingId ?? "";

    setSelectedTierIndex(index);
    trackUmamiEvent("topup_tier_select", { credits, pricingId });
  }, []);

  const handleBuyTopup = useCallback(async () => {
    if (!selectedTier || checkoutInProgress) {
      return;
    }

    setPending(true);
    trackUmamiEvent("checkout_start", {
      credits: selectedTier.credits,
      kind: "credits_topup",
      pricingId: selectedTier.pricingId || undefined,
    });

    try {
      const result = await purchaseCheckout({
        kind: "credits_topup",
        ...(selectedTier.pricingId ? { pricingId: selectedTier.pricingId } : { quantity: 1 }),
      });

      if (result.status === "overlay") {
        trackUmamiEvent("checkout_overlay", { kind: "credits_topup" });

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
                trackUmamiEvent("checkout_complete", { kind: "credits_topup" });
                await refreshProfile();
              },
            },
          );

          if (checkoutResult.purchaseCompleted) {
            toast.success(t("buyCreditsThanksTitle"), {
              description: t("buyCreditsThanksDescription"),
            });
            closeModal();
          }
        } finally {
          suppressCloseRef.current = false;
          setCheckoutActive(false);
          setConfirmingPurchase(false);
        }

        return;
      }

      trackUmamiEvent("checkout_complete", { kind: "credits_topup" });
      applyBillingSnapshot({
        credits: result.credits,
        subscriptionTier: toSubscriptionTier(result.currentTier),
      });
      toast.success(t("buyCreditsThanksTitle"), {
        description: t("buyCreditsThanksDescription"),
      });
      await refreshProfile();
      closeModal();
    } catch (checkoutError: unknown) {
      trackUmamiEvent("checkout_failed", { kind: "credits_topup" });
      reportCheckoutFailure(checkoutError, { kind: "credits_topup" });

      toast.error(resolveCheckoutFailureMessage(checkoutError, { locale, t }), {
        description: resolveCheckoutFailureToast(checkoutError, { locale, t }).description,
      });
    } finally {
      setPending(false);
    }
  }, [
    applyBillingSnapshot,
    checkoutInProgress,
    closeModal,
    locale,
    openFreemiusCheckout,
    refreshProfile,
    selectedTier,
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

      closeModal();
    },
    [closeModal, isOpeningDismissGuarded, shouldBlockDismiss],
  );

  const title = insufficient ? t("insufficientCreditsTitle") : t("buyCreditsTitle");
  const description = insufficient ? t("insufficientCreditsDescription") : t("buyCreditsDescription");

  return {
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
    locale,
    packSavings,
    pricing,
    selectedTier,
    selectedTierIndex,
    t,
    title,
    topupOptions,
  };
}
