import { queryKeys } from "@/shared/lib/query-keys";

import type { QueryClient } from "@tanstack/react-query";

/** Drops cached server data tied to the signed-in user (call on logout). */
export function clearAuthenticatedQueryCache(queryClient: QueryClient) {
  queryClient.removeQueries({ queryKey: queryKeys.billingState });
  queryClient.removeQueries({ queryKey: queryKeys.userImages });
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] === "projects" || query.queryKey[0] === "editor-state",
  });
}
