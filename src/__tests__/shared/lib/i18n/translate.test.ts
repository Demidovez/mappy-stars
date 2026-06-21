import { describe, expect, it } from "vitest";

import { translateKey } from "@/shared/lib/i18n/translate";

describe("translateKey", () => {
  it("returns translation for existing key", () => {
    const result = translateKey("en", "apiErrorNotFound");

    expect(result).toBe("Not found");
  });

  it("returns ru translation when key exists in ru locale", () => {
    const ruResult = translateKey("ru", "apiErrorNotFound");

    expect(ruResult).toBe("Не найдено");
  });

  it("returns the key itself when not found in any locale", () => {
    const result = translateKey("en", "nonexistent.key");

    expect(result).toBe("nonexistent.key");
  });

  it("interpolates params into template", () => {
    const result = translateKey("en", "apiErrorImageTooLarge", { maxMb: "50" });

    expect(result).toBe("Each file must be at most 50 MB");
  });

  it("handles numeric params", () => {
    const result = translateKey("en", "apiErrorImageTooLarge", { maxMb: 50 });

    expect(result).toBe("Each file must be at most 50 MB");
  });
});
