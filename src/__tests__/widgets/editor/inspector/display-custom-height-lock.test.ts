import { describe, expect, it } from "vitest";

import { resolveDisplayCustomHeightLocked } from "@/widgets/editor/inspector/utils/display-custom-height-lock";

const passiveNonSquare = {
  showCustomFields: true,
  customEditorOpen: false,
  posterWidthCmStr: "21",
  posterHeightCmStr: "29.7",
} as const;

describe("resolveDisplayCustomHeightLocked", () => {
  it("auto-unlocks height for a passive non-square custom preset until the user toggles the lock", () => {
    expect(
      resolveDisplayCustomHeightLocked({
        ...passiveNonSquare,
        customHeightLocked: true,
        heightLockUserTouched: false,
      }),
    ).toBe(false);
  });

  it("respects a manual lock after the user toggles the lock control", () => {
    expect(
      resolveDisplayCustomHeightLocked({
        ...passiveNonSquare,
        customHeightLocked: true,
        heightLockUserTouched: true,
      }),
    ).toBe(true);
  });

  it("uses stored lock state while the custom editor is open", () => {
    expect(
      resolveDisplayCustomHeightLocked({
        ...passiveNonSquare,
        customEditorOpen: true,
        customHeightLocked: true,
        heightLockUserTouched: false,
      }),
    ).toBe(true);
  });
});
