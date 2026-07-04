import { DIVIDER_TYPES, type DividerType } from "@/shared/lib/divider-type";

export const DIVIDER_TYPE_LABEL_KEYS: Record<DividerType, string> = {
  solid: "Solid line",
  "solid-square": "Square line",
  dashed: "Dashed line",
  dotted: "Dotted line",
  "dash-dot": "Dash-dot line",
  double: "Double line",
  "custom-shape": "Custom shape",
};

export const DIVIDER_TYPE_OPTIONS = DIVIDER_TYPES.map((value) => ({
  value,
  labelKey: DIVIDER_TYPE_LABEL_KEYS[value],
}));
