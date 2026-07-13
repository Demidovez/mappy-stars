import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ServiceUnavailableError } from "@/server/http/errors";
import { fetchGeoapifyAutocomplete, getGeoapifyApiKey } from "@/server/modules/places/geoapify-client";
import { clearPlacesAutocompleteCache, searchPlaces } from "@/server/modules/places/places-service";

vi.mock("@/server/modules/places/geoapify-client", () => ({
  fetchGeoapifyAutocomplete: vi.fn(),
  getGeoapifyApiKey: vi.fn(),
}));

const fetchGeoapifyAutocompleteMock = vi.mocked(fetchGeoapifyAutocomplete);
const getGeoapifyApiKeyMock = vi.mocked(getGeoapifyApiKey);

beforeEach(() => {
  vi.clearAllMocks();
  clearPlacesAutocompleteCache();
  getGeoapifyApiKeyMock.mockReturnValue("test-key");
});

afterEach(() => {
  clearPlacesAutocompleteCache();
});

describe("searchPlaces", () => {
  it("throws when Geoapify is not configured", async () => {
    getGeoapifyApiKeyMock.mockReturnValue(undefined);

    await expect(searchPlaces({ q: "Moscow" })).rejects.toBeInstanceOf(ServiceUnavailableError);
    expect(fetchGeoapifyAutocompleteMock).not.toHaveBeenCalled();
  });

  it("returns mapped suggestions from Geoapify", async () => {
    fetchGeoapifyAutocompleteMock.mockResolvedValue([
      {
        label: "Moscow, Russia",
        lat: 55.7558,
        lon: 37.6173,
        timezone: 3,
      },
    ]);

    const suggestions = await searchPlaces({ q: "Moscow" });

    expect(suggestions).toEqual([
      {
        label: "Moscow, Russia",
        lat: 55.7558,
        lon: 37.6173,
        timezone: 3,
      },
    ]);
    expect(fetchGeoapifyAutocompleteMock).toHaveBeenCalledWith({
      apiKey: "test-key",
      biasLat: undefined,
      biasLon: undefined,
      query: "Moscow",
    });
  });

  it("reuses cached suggestions for identical queries", async () => {
    fetchGeoapifyAutocompleteMock.mockResolvedValue([
      {
        label: "Berlin, Germany",
        lat: 52.52,
        lon: 13.405,
      },
    ]);

    await searchPlaces({ q: "Berlin" });
    await searchPlaces({ q: "Berlin" });

    expect(fetchGeoapifyAutocompleteMock).toHaveBeenCalledTimes(1);
  });
});
