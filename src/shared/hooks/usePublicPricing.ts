import { useEffect, useState } from "react";

import { type CreditsPricing, getPublicPricing } from "@/shared/api";

export function usePublicPricing(): CreditsPricing | null {
  const [pricing, setPricing] = useState<CreditsPricing | null>(null);

  useEffect(() => {
    let cancelled = false;

    void getPublicPricing()
      .then((nextPricing) => {
        if (!cancelled) {
          setPricing(nextPricing);
        }
      })
      .catch(() => {
        /* section keeps i18n fallbacks until pricing loads */
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return pricing;
}
