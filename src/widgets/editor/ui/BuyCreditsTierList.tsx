import { Coins } from "lucide-react";

import { type TopupPricingOption } from "@/shared/api";
import { applyTemplate, formatUsdPrice } from "@/shared/lib/format-marketing-pricing";
import { type LocaleContextValue } from "@/shared/lib/i18n/locale-context-value";

import { tierButtonClass, tierIconWrapClass } from "./buy-credits-modal-constants";
import { type TopupPackSavings } from "./buy-credits-topup-pricing";

type BuyCreditsTierListProps = {
  checkoutInProgress: boolean;
  locale: LocaleContextValue["locale"];
  packSavings: Array<null | TopupPackSavings>;
  selectedTierIndex: number;
  t: LocaleContextValue["t"];
  topupOptions: TopupPricingOption[];
  onTierSelect: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

export const BuyCreditsTierList = ({
  checkoutInProgress,
  locale,
  onTierSelect,
  packSavings,
  selectedTierIndex,
  t,
  topupOptions,
}: BuyCreditsTierListProps) => {
  return (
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
            onClick={onTierSelect}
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
              <span className={`text-[15px] tracking-[0.3px] ${isSelected ? "text-white/80" : "text-[#00373e]/70"}`}>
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
  );
};
