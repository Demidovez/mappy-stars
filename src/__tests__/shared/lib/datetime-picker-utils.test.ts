import { describe, expect, it } from "vitest";

import {
  formatDateForDisplay,
  formatIsoDate,
  formatTimeForDisplay,
  formatTimeValue,
  parseIsoDate,
  parseTimeValue,
} from "@/shared/lib/datetime-picker-utils";

describe("datetime-picker-utils", () => {
  describe("parseIsoDate", () => {
    it("parses valid ISO dates", () => {
      const date = parseIsoDate("2026-07-15");

      expect(date).toBeInstanceOf(Date);
      expect(date?.getFullYear()).toBe(2026);
      expect(date?.getMonth()).toBe(6);
      expect(date?.getDate()).toBe(15);
    });

    it("rejects invalid dates", () => {
      expect(parseIsoDate("2026-13-01")).toBeUndefined();
      expect(parseIsoDate("not-a-date")).toBeUndefined();
      expect(parseIsoDate("")).toBeUndefined();
    });
  });

  describe("formatIsoDate", () => {
    it("formats with zero padding", () => {
      expect(formatIsoDate(new Date(2026, 0, 5))).toBe("2026-01-05");
    });
  });

  describe("formatDateForDisplay", () => {
    it("uses locale-aware formatting", () => {
      expect(formatDateForDisplay("2026-07-15", "en-US")).toBe("7/15/2026");
      expect(formatDateForDisplay("2026-07-15", "de-DE")).toBe("15.7.2026");
    });

    it("returns raw value when parsing fails", () => {
      expect(formatDateForDisplay("invalid")).toBe("invalid");
    });
  });

  describe("parseTimeValue", () => {
    it("parses HH:MM:SS", () => {
      expect(parseTimeValue("21:00:00")).toEqual({ hours: 21, minutes: 0, seconds: 0 });
    });

    it("parses HH:MM without seconds", () => {
      expect(parseTimeValue("09:30")).toEqual({ hours: 9, minutes: 30, seconds: 0 });
    });

    it("clamps out-of-range values", () => {
      expect(parseTimeValue("25:70:90")).toEqual({ hours: 23, minutes: 59, seconds: 59 });
    });

    it("falls back to midnight for invalid input", () => {
      expect(parseTimeValue("")).toEqual({ hours: 0, minutes: 0, seconds: 0 });
      expect(parseTimeValue("bad")).toEqual({ hours: 0, minutes: 0, seconds: 0 });
    });
  });

  describe("formatTimeValue", () => {
    it("pads segments", () => {
      expect(formatTimeValue({ hours: 3, minutes: 4, seconds: 5 })).toBe("03:04:05");
    });
  });

  describe("formatTimeForDisplay", () => {
    it("uses locale-aware formatting", () => {
      expect(formatTimeForDisplay("21:00:00", "en-US")).toMatch(/9:00:00\s?PM/);
    });
  });
});
