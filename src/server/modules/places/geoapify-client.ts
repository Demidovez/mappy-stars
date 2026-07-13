import { getEnv } from "@/server/config/env";
import { BadGatewayError } from "@/server/http/errors";

import { timezoneOffsetHoursFromGeoapify } from "./timezone-offset";

import type { PlaceSuggestion } from "./types";

type GeoapifyAutocompleteResult = {
  formatted?: string;
  lat?: number;
  lon?: number;
  timezone?: {
    offset_DST_seconds?: number;
    offset_STD_seconds?: number;
  };
};

type GeoapifyAutocompleteResponse = {
  results?: GeoapifyAutocompleteResult[];
};

const GEOAPIFY_AUTOCOMPLETE_URL = "https://api.geoapify.com/v1/geocode/autocomplete";
const GEOAPIFY_LANG = "en";
const REQUEST_TIMEOUT_MS = 8_000;

function buildLabel(result: GeoapifyAutocompleteResult): null | string {
  if (typeof result.formatted === "string" && result.formatted.trim()) {
    return result.formatted.trim();
  }

  return null;
}

function mapGeoapifyResult(result: GeoapifyAutocompleteResult): null | PlaceSuggestion {
  const label = buildLabel(result);

  if (!label || !Number.isFinite(result.lat) || !Number.isFinite(result.lon)) {
    return null;
  }

  return {
    label,
    lat: result.lat as number,
    lon: result.lon as number,
    timezone: timezoneOffsetHoursFromGeoapify(result.timezone),
  };
}

export async function fetchGeoapifyAutocomplete(opts: {
  apiKey: string;
  query: string;
  biasLat?: number;
  biasLon?: number;
}): Promise<PlaceSuggestion[]> {
  const url = new URL(GEOAPIFY_AUTOCOMPLETE_URL);

  url.searchParams.set("text", opts.query);
  url.searchParams.set("format", "json");
  url.searchParams.set("lang", GEOAPIFY_LANG);
  url.searchParams.set("limit", "5");
  url.searchParams.set("apiKey", opts.apiKey);

  if (opts.biasLat !== undefined && opts.biasLon !== undefined) {
    url.searchParams.set("bias", `proximity:${opts.biasLon},${opts.biasLat}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new BadGatewayError();
    }

    const payload = (await response.json()) as GeoapifyAutocompleteResponse;
    const results = Array.isArray(payload.results) ? payload.results : [];

    return results.map(mapGeoapifyResult).filter((item): item is PlaceSuggestion => item !== null);
  } catch (error) {
    if (error instanceof BadGatewayError) {
      throw error;
    }

    throw new BadGatewayError();
  } finally {
    clearTimeout(timeout);
  }
}

export function getGeoapifyApiKey(): string | undefined {
  return getEnv("GEOAPIFY_API_KEY")?.trim() || undefined;
}
