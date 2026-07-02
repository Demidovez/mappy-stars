import { describe, expect, it } from "vitest";

import { parseAcceptLanguageHeader, resolveMetadataLocale } from "@/shared/lib/i18n/locale-preference";

describe("locale preference helpers", () => {
  it("parses bare language codes", () => {
    expect(parseAcceptLanguageHeader("ru")).toBe("ru");
    expect(parseAcceptLanguageHeader("en-GB")).toBe("en");
  });

  it("defaults to English when nothing matches", () => {
    expect(resolveMetadataLocale({})).toBe("en");
  });
});
