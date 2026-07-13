import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchGeoapifyAutocomplete } from "@/server/modules/places/geoapify-client";

describe("fetchGeoapifyAutocomplete", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps Geoapify autocomplete results into place suggestions", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              formatted: "Moscow, Russia",
              lat: 55.7558,
              lon: 37.6173,
              timezone: { offset_STD_seconds: 10_800 },
            },
            {
              formatted: "",
              lat: 1,
              lon: 2,
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    vi.stubGlobal("fetch", fetchMock);

    const suggestions = await fetchGeoapifyAutocomplete({
      apiKey: "test-key",
      query: "Moscow",
    });

    expect(suggestions).toEqual([
      {
        label: "Moscow, Russia",
        lat: 55.7558,
        lon: 37.6173,
        timezone: 3,
      },
    ]);

    const requestUrl = new URL(String(fetchMock.mock.calls[0]?.[0]));

    expect(requestUrl.origin + requestUrl.pathname).toBe("https://api.geoapify.com/v1/geocode/autocomplete");
    expect(requestUrl.searchParams.get("text")).toBe("Moscow");
    expect(requestUrl.searchParams.get("lang")).toBe("en");
    expect(requestUrl.searchParams.get("apiKey")).toBe("test-key");
  });
});
