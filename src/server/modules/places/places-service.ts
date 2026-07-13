import { ServiceUnavailableError } from "@/server/http/errors";

import { fetchGeoapifyAutocomplete, getGeoapifyApiKey } from "./geoapify-client";

import type { PlacesAutocompleteQuery } from "./schemas";
import type { PlaceSuggestion } from "./types";

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

type CacheEntry = {
  expiresAt: number;
  suggestions: PlaceSuggestion[];
};

const cache = new Map<string, CacheEntry>();

function cacheKey(query: PlacesAutocompleteQuery): string {
  const bias =
    query.biasLat !== undefined && query.biasLon !== undefined
      ? `${query.biasLat.toFixed(4)},${query.biasLon.toFixed(4)}`
      : "none";

  return `${bias}:${query.q.toLowerCase()}`;
}

function readCache(key: string): null | PlaceSuggestion[] {
  const entry = cache.get(key);

  if (!entry) {
    return null;
  }

  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);

    return null;
  }

  return entry.suggestions;
}

function writeCache(key: string, suggestions: PlaceSuggestion[]): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;

    if (oldestKey) {
      cache.delete(oldestKey);
    }
  }

  cache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    suggestions,
  });
}

export async function searchPlaces(query: PlacesAutocompleteQuery): Promise<PlaceSuggestion[]> {
  const apiKey = getGeoapifyApiKey();

  if (!apiKey) {
    throw new ServiceUnavailableError();
  }

  const key = cacheKey(query);
  const cached = readCache(key);

  if (cached) {
    return cached;
  }

  const suggestions = await fetchGeoapifyAutocomplete({
    apiKey,
    biasLat: query.biasLat,
    biasLon: query.biasLon,
    query: query.q,
  });

  writeCache(key, suggestions);

  return suggestions;
}

/** Test helper — clears the in-process autocomplete cache. */
export function clearPlacesAutocompleteCache(): void {
  cache.clear();
}
