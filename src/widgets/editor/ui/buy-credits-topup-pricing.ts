import { type CreditsPricing, type TopupPricingOption } from "@/shared/api";

export type TopupPackSavings = {
  percent: number;
};

export function resolveTopupOptions(pricing: CreditsPricing): TopupPricingOption[] {
  if (pricing.topupOptions.length > 0) {
    return pricing.topupOptions;
  }

  return [{ credits: pricing.topupCredits, priceUsd: pricing.topupUnitPriceUsd, pricingId: "" }];
}

export function computeTopupPackSavings(options: TopupPricingOption[]): Array<null | TopupPackSavings> {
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
