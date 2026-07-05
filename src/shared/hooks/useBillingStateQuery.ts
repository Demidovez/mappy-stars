import { useQuery } from "@tanstack/react-query";

import { getBillingState } from "@/shared/api";
import { queryKeys } from "@/shared/lib/query-keys";

export function useBillingStateQuery(enabled: boolean) {
  return useQuery({
    enabled,
    queryFn: ({ signal }) => getBillingState(signal),
    queryKey: queryKeys.billingState,
  });
}
