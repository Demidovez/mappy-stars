import { Coins, Loader2Icon } from "lucide-react";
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
import { applyTemplate, formatUsdPrice } from "@/shared/lib/format-marketing-pricing";
import { isFreemiusCheckoutTarget } from "@/shared/lib/freemius-checkout-dom";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/shared/ui";
import { PrimaryButton } from "@/widgets/page-home/ui/PrimaryButton";

interface BuyCreditsModalProps {
  open: boolean;
  /** When opened because a download was blocked by an empty balance. */
  insufficient?: boolean;
  onOpenChange: (open: boolean) => void;
}

function resolveTopupOptions(pricing: CreditsPricing): TopupPricingOption[] {
  if (pricing.topupOptions.length > 0) {
    return pricing.topupOptions;
  }

  return [{ credits: pricing.topupCredits, priceUsd: pricing.topupUnitPriceUsd, pricingId: "" }];
}

type PackSavings = {
  percent: number;
};

function computeTopupPackSavings(options: TopupPricingOption[]): Array<null | PackSavings> {
  const base = options[0];

  if (!base || base.credits <= 0) {
    return options.map(() => null);
  }

  const baseRate = base.priceUsd / base.credits;

  return options.map((option, index) => {
    if (index === 0) {
      return null;
    }

    const listPrice = baseRate * option.credits;
    const amountUsd = listPrice - option.priceUsd;

    if (amountUsd < 0.01) {
      return null;
    }

    const percent = listPrice > 0 ? Math.round((amountUsd / listPrice) * 100) : 0;

    if (percent < 1) {
      return null;
    }

    return { percent };
  });
}

const dialogShellClass =
  "max-w-[480px] gap-8 rounded-[36px] border-0 bg-white px-6 py-10 text-[#00373e] shadow-[0_24px_60px_-28px_rgba(0,55,62,0.18)] ring-0 sm:rounded-[50px] sm:px-8 sm:py-12";

const secondaryButtonClass =
  "inline-flex h-[54px] w-full min-w-0 cursor-pointer items-center justify-center rounded-[100px] bg-[#00373e]/8 px-8 text-[17px] font-semibold tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:bg-[#00373e]/12 disabled:cursor-not-allowed disabled:opacity-40";

const tierButtonClass =
  "flex w-full cursor-pointer items-center gap-4 rounded-[24px] px-4 py-4 text-left transition-colors duration-200 ease-out disabled:cursor-not-allowed disabled:opacity-40";

const tierIconWrapClass = "flex size-11 shrink-0 items-center justify-center rounded-full";
const checkoutPassiveClass = "pointer-events-none";

export const BuyCreditsModal = ({ open, onOpenChange, insufficient = false }: BuyCreditsModalProps) => {
  const { locale, t } = useLocale();
  const { refreshProfile, applyBillingSnapshot } = useAuth();
  const { openFreemiusCheckout } = useFreemiusCheckout();
  const [pricing, setPricing] = useState<CreditsPricing | null>(null);
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [pending, setPending] = useState(false);
  const [confirmingPurchase, setConfirmingPurchase] = useState(false);
  const [checkoutActive, setCheckoutActive] = useState(false);
  const suppressCloseRef = useRef(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const topupOptions = useMemo(() => (pricing ? resolveTopupOptions(pricing) : []), [pricing]);

  if (open !== prevOpen) {
    setPrevOpen(open);

    if (open) {
      setCheckoutActive(false);
      setConfirmingPurchase(false);
      setPending(false);
    }
  }

  const packSavings = useMemo(() => computeTopupPackSavings(topupOptions), [topupOptions]);
  const selectedTier = topupOptions[selectedTierIndex] ?? topupOptions[0];
  const checkoutInProgress = pending || checkoutActive || confirmingPurchase;

  useEffect(() => {
    if (!open) {
      suppressCloseRef.current = false;

      return;
    }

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
    [checkoutActive, confirmingPurchase, onOpenChange],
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
      if (isFreemiusCheckoutTarget(event.target)) {
        event.preventDefault();

        return;
      }

      if (shouldBlockDismiss) {
        event.preventDefault();
      }
    },
    [shouldBlockDismiss],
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
      if (isFreemiusCheckoutTarget(event.target)) {
        return;
      }

      if (shouldBlockDismiss) {
        return;
      }

      closeModal();
    },
    [closeModal, shouldBlockDismiss],
  );

  const title = insufficient ? t("insufficientCreditsTitle") : t("buyCreditsTitle");
  const description = insufficient ? t("insufficientCreditsDescription") : t("buyCreditsDescription");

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
            <div className="flex flex-col gap-3">
              {topupOptions.map((option, index) => {
                const isSelected = index === selectedTierIndex;
                const savings = packSavings[index];

                return (
                  <button
                    className={`${tierButtonClass} ${
                      isSelected ? "bg-[#00373e] text-white" : "bg-[#00373e]/8 text-[#00373e] hover:bg-[#00373e]/12"
                    }`}
                    data-tier-credits={option.credits}
                    data-tier-index={index}
                    data-tier-pricing-id={option.pricingId}
                    disabled={checkoutInProgress}
                    key={option.pricingId || String(option.credits)}
                    onClick={handleTierSelect}
                    type="button"
                  >
                    <span
                      className={`${tierIconWrapClass} ${
                        isSelected ? "bg-white/15 text-white" : "bg-[#00373e]/10 text-[#00373e]"
                      }`}
                    >
                      <Coins aria-hidden className="size-5" strokeWidth={2} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[20px] font-semibold tabular-nums tracking-[0.3px]">
                        {option.credits.toLocaleString(locale === "ru" ? "ru-RU" : "en-US")} {t("credits")}
                      </span>
                      <span
                        className={`text-[15px] tracking-[0.3px] ${isSelected ? "text-white/80" : "text-[#00373e]/70"}`}
                      >
                        {formatUsdPrice(option.priceUsd)}
                      </span>
                    </span>
                    {savings ? (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-semibold tracking-[0.2px] ${
                          isSelected ? "bg-white/15 text-white" : "bg-[#00373e]/10 text-[#00373e]/80"
                        }`}
                      >
                        {applyTemplate(t("buyCreditsPackSavings"), { percent: String(savings.percent) })}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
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
              {t("cancel")}
            </button>
            <PrimaryButton
              className="min-w-0! w-full flex-1 text-[17px]!"
              disabled={!pricing || !selectedTier || checkoutInProgress}
              loading={checkoutInProgress}
              onClick={handleBuyTopup}
              type="button"
            >
              {t("buyCreditsBuyTopup")}
            </PrimaryButton>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
