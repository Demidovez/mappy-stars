import { useEffect, useRef, useState } from "react";

import { getApiBaseUrl } from "@/shared/api/api-base-url";

import type { PlacesAutocompleteResponse, PlaceSuggestion } from "./types";

const DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 3;

type UsePlaceSuggestionsOptions = {
  query: string;
  biasLat?: number;
  biasLon?: number;
  enabled?: boolean;
};

type UsePlaceSuggestionsResult = {
  error: boolean;
  isLoading: boolean;
  suggestions: PlaceSuggestion[];
};

export function usePlaceSuggestions({
  biasLat,
  biasLon,
  enabled = true,
  query,
}: UsePlaceSuggestionsOptions): UsePlaceSuggestionsResult {
  const trimmedQuery = query.trim();
  const shouldFetch = enabled && trimmedQuery.length >= MIN_QUERY_LENGTH;
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (!shouldFetch) {
      requestIdRef.current += 1;

      return;
    }

    const requestId = requestIdRef.current + 1;

    requestIdRef.current = requestId;

    const loadingTimer = setTimeout(() => {
      if (requestIdRef.current !== requestId) {
        return;
      }

      setIsLoading(true);
      setError(false);
    }, 0);

    const timer = setTimeout(() => {
      const params = new URLSearchParams({
        q: trimmedQuery,
      });

      if (biasLat !== undefined && Number.isFinite(biasLat)) {
        params.set("biasLat", String(biasLat));
      }

      if (biasLon !== undefined && Number.isFinite(biasLon)) {
        params.set("biasLon", String(biasLon));
      }

      void fetch(`${getApiBaseUrl()}/places/autocomplete?${params.toString()}`, {
        credentials: "include",
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("places autocomplete failed");
          }

          return (await response.json()) as PlacesAutocompleteResponse;
        })
        .then((payload) => {
          if (requestIdRef.current !== requestId) {
            return;
          }

          setSuggestions(Array.isArray(payload.suggestions) ? payload.suggestions : []);
          setError(false);
        })
        .catch(() => {
          if (requestIdRef.current !== requestId) {
            return;
          }

          setSuggestions([]);
          setError(true);
        })
        .finally(() => {
          if (requestIdRef.current === requestId) {
            setIsLoading(false);
          }
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(loadingTimer);
      clearTimeout(timer);
    };
  }, [biasLat, biasLon, shouldFetch, trimmedQuery]);

  if (!shouldFetch) {
    return { error: false, isLoading: false, suggestions: [] };
  }

  return { error, isLoading, suggestions };
}
