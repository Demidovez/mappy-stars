import { useQuery } from "@tanstack/react-query";

import { type CreditsPricing, getPublicPricing } from "@/shared/api";
import { DEFAULT_CREDITS_PRICING } from "@/shared/lib/credits-pricing-default";
import { queryKeys } from "@/shared/lib/query-keys";

const PUBLIC_PRICING_STALE_TIME_MS = 5 * 60 * 1000;

export function usePublicPricing(): CreditsPricing {
  const { data } = useQuery({
    placeholderData: DEFAULT_CREDITS_PRICING,
    queryFn: ({ signal }) => getPublicPricing(signal),
    queryKey: queryKeys.publicPricing,
    staleTime: PUBLIC_PRICING_STALE_TIME_MS,
  });

  return data ?? DEFAULT_CREDITS_PRICING;
}
