import { describe, expect, it } from "vitest";

import { coerceDividerCustomShape, dividerCustomShapeSourceKey } from "@/shared/lib/divider-shapes/custom-shape";

describe("dividerCustomShapeSourceKey", () => {
  it("differs when builtin shape id changes", () => {
    const a = dividerCustomShapeSourceKey(coerceDividerCustomShape({ kind: "builtin", builtinId: "floral-scroll-a" }));
    const b = dividerCustomShapeSourceKey(coerceDividerCustomShape({ kind: "builtin", builtinId: "floral-scroll-b" }));

    expect(a).toBe("builtin:floral-scroll-a");
    expect(b).toBe("builtin:floral-scroll-b");
    expect(a).not.toBe(b);
  });

  it("differs when user image aspect ratio changes", () => {
    const userId = "aaaaaaaaaaaaaaaaaaaaaaaa";
    const withoutAspect = dividerCustomShapeSourceKey(coerceDividerCustomShape({ kind: "user", userImageId: userId }));

    const withAspect = dividerCustomShapeSourceKey(
      coerceDividerCustomShape({ aspectRatio: 3.5, kind: "user", userImageId: userId }),
    );

    expect(withoutAspect).toBe(`user:${userId}:`);
    expect(withAspect).toBe(`user:${userId}:3.5`);
    expect(withoutAspect).not.toBe(withAspect);
  });

  it("is stable across object identity for the same config", () => {
    const raw = { builtinId: "floral-scroll-g", kind: "builtin" as const };
    const left = dividerCustomShapeSourceKey(coerceDividerCustomShape(raw));
    const right = dividerCustomShapeSourceKey(coerceDividerCustomShape({ ...raw }));

    expect(left).toBe(right);
  });
});
