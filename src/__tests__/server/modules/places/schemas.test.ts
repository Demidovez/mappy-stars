import { describe, expect, it } from "vitest";

import { placesAutocompleteQuerySchema } from "@/server/modules/places/schemas";

describe("placesAutocompleteQuerySchema", () => {
  it("accepts a plain query without bias", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "Paris" });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.biasLat).toBeUndefined();
      expect(result.data.biasLon).toBeUndefined();
    }
  });

  it("trims the query", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "  Paris  " });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.q).toBe("Paris");
    }
  });

  it("applies the minimum length after trimming", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "  ab  " });

    expect(result.success).toBe(false);
  });

  it("rejects a query over 200 characters", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "a".repeat(201) });

    expect(result.success).toBe(false);
  });

  it("coerces bias coordinates from query-string values", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "Paris", biasLat: "48.85", biasLon: "2.35" });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.biasLat).toBe(48.85);
      expect(result.data.biasLon).toBe(2.35);
    }
  });

  it("rejects a non-numeric bias value", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "Paris", biasLat: "north" });

    expect(result.success).toBe(false);
  });

  it("rejects a latitude outside [-90, 90]", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "Paris", biasLat: 90.1 });

    expect(result.success).toBe(false);
  });

  it("rejects a longitude outside [-180, 180]", () => {
    const result = placesAutocompleteQuerySchema.safeParse({ q: "Paris", biasLon: -180.5 });

    expect(result.success).toBe(false);
  });
});
