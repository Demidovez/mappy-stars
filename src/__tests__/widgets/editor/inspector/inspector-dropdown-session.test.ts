import { describe, expect, it } from "vitest";

import {
  INSPECTOR_DROPDOWN_IDS,
  reduceInspectorDropdownOpenId,
} from "@/widgets/editor/inspector/ui/InspectorDropdownSessionProvider";

const DIVIDER_SHAPE_DROPDOWN_ID = "divider-shape";

describe("reduceInspectorDropdownOpenId", () => {
  it("opens the requested dropdown", () => {
    expect(reduceInspectorDropdownOpenId(null, DIVIDER_SHAPE_DROPDOWN_ID, true)).toBe(DIVIDER_SHAPE_DROPDOWN_ID);
    expect(reduceInspectorDropdownOpenId(INSPECTOR_DROPDOWN_IDS.export, DIVIDER_SHAPE_DROPDOWN_ID, true)).toBe(
      DIVIDER_SHAPE_DROPDOWN_ID,
    );
  });

  it("closes only the active dropdown", () => {
    expect(reduceInspectorDropdownOpenId(INSPECTOR_DROPDOWN_IDS.export, INSPECTOR_DROPDOWN_IDS.export, false)).toBe(
      null,
    );
    expect(reduceInspectorDropdownOpenId(DIVIDER_SHAPE_DROPDOWN_ID, INSPECTOR_DROPDOWN_IDS.export, false)).toBe(
      DIVIDER_SHAPE_DROPDOWN_ID,
    );
  });

  it("keeps a newly opened dropdown when the previous one closes in the same interaction", () => {
    let openId: null | string = INSPECTOR_DROPDOWN_IDS.export;

    openId = reduceInspectorDropdownOpenId(openId, DIVIDER_SHAPE_DROPDOWN_ID, true);
    openId = reduceInspectorDropdownOpenId(openId, INSPECTOR_DROPDOWN_IDS.export, false);

    expect(openId).toBe(DIVIDER_SHAPE_DROPDOWN_ID);
  });
});
