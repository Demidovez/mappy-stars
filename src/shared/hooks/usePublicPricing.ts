import { useEffect, useState } from "react";

import { type CreditsPricing, getPublicPricing } from "@/shared/api";
import { DEFAULT_CREDITS_PRICING } from "@/shared/lib/credits-pricing-default";

export function usePublicPricing(): CreditsPricing {
  const [pricing, setPricing] = useState<CreditsPricing>(DEFAULT_CREDITS_PRICING);

  useEffect(() => {
    let cancelled = false;

    void getPublicPricing()
      .then((nextPricing) => {
        if (!cancelled) {
          setPricing(nextPricing);
        }
      })
      .catch(() => {
        /* keep DEFAULT_CREDITS_PRICING */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return pricing;
}
