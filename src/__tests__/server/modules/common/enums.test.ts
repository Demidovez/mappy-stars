import { describe, expect, it } from "vitest";

import { PROJECT_ELEMENT_TYPES, ProjectElementType, SubscriptionTier } from "@/server/modules/common/enums";

describe("SubscriptionTier", () => {
  it("has FREE, PLUS, PRO", () => {
    expect(SubscriptionTier.Free).toBe("FREE");
    expect(SubscriptionTier.Plus).toBe("PLUS");
    expect(SubscriptionTier.Pro).toBe("PRO");
  });
});

describe("ProjectElementType", () => {
  it("has all element types", () => {
    expect(ProjectElementType.StarMap).toBe("star-map");
    expect(ProjectElementType.Date).toBe("date");
    expect(ProjectElementType.Divider).toBe("divider");
    expect(ProjectElementType.Text).toBe("text");
    expect(ProjectElementType.Coordinates).toBe("coordinates");
    expect(ProjectElementType.CanvasFrame).toBe("canvas-frame");
    expect(ProjectElementType.Image).toBe("image");
  });
});

describe("PROJECT_ELEMENT_TYPES", () => {
  it("contains all element types", () => {
    expect(PROJECT_ELEMENT_TYPES).toContain("star-map");
    expect(PROJECT_ELEMENT_TYPES).toContain("date");
    expect(PROJECT_ELEMENT_TYPES).toContain("image");
    expect(PROJECT_ELEMENT_TYPES).toHaveLength(7);
  });
});
