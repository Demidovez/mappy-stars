import { describe, expect, it } from "vitest";

import { cssFontFaceFamily, cssFontFamilyValue } from "@/shared/lib/google-fonts/css-font-family";

describe("css-font-family", () => {
  it("quotes families with spaces and appends fallback", () => {
    expect(cssFontFamilyValue("Open Sans")).toBe('"Open Sans", sans-serif');
    expect(cssFontFamilyValue("Inter")).toBe("Inter, sans-serif");
    expect(cssFontFamilyValue("")).toBe("inherit");
  });

  it("builds face-only names for document.fonts checks", () => {
    expect(cssFontFaceFamily("Open Sans")).toBe('"Open Sans"');
    expect(cssFontFaceFamily("Inter")).toBe("Inter");
  });
});
