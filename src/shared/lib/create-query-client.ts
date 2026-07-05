import { QueryClient } from "@tanstack/react-query";

import { ApiRequestError } from "@/shared/api/http-error";

const MAX_QUERY_RETRIES = 1;

/**
 * A failed 4xx request won't succeed on retry (bad input, missing resource, not
 * authenticated), so retrying only delays the error surfacing. 408 (timeout) and
 * 429 (rate limit) are the transient exceptions worth retrying.
 */
function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiRequestError) {
    const { status } = error;
    const isTransientClientError = status === 408 || status === 429;

    if (status >= 400 && status < 500 && !isTransientClientError) {
      return false;
    }
  }

  return failureCount < MAX_QUERY_RETRIES;
}

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        retry: shouldRetryQuery,
        staleTime: 30_000,
      },
    },
  });
}
