import { describe, expect, it } from "vitest";

import {
  applyTemplate,
  estimatePosterDownloads,
  formatCreditsCount,
  formatUsdPrice,
} from "@/shared/lib/format-marketing-pricing";

describe("formatUsdPrice", () => {
  it("formats integer price without decimals", () => {
    expect(formatUsdPrice(10)).toBe("$10");
  });

  it("formats fractional price with decimals", () => {
    expect(formatUsdPrice(10.5)).toBe("$10.50");
  });
});

describe("formatCreditsCount", () => {
  it("formats with US locale", () => {
    expect(formatCreditsCount(1000, "en")).toBe("1,000");
  });

  it("formats with RU locale", () => {
    const result = formatCreditsCount(1000, "ru");

    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("applyTemplate", () => {
  it("replaces template variables", () => {
    expect(applyTemplate("Hello {{name}}", { name: "World" })).toBe("Hello World");
  });

  it("replaces multiple variables", () => {
    expect(applyTemplate("{{a}} and {{b}}", { a: "1", b: "2" })).toBe("1 and 2");
  });
});

describe("estimatePosterDownloads", () => {
  it("returns floor division", () => {
    expect(estimatePosterDownloads(100, 30)).toBe(3);
  });

  it("returns 0 when export cost is 0", () => {
    expect(estimatePosterDownloads(100, 0)).toBe(0);
  });

  it("returns 0 when export cost is negative", () => {
    expect(estimatePosterDownloads(100, -1)).toBe(0);
  });
});
