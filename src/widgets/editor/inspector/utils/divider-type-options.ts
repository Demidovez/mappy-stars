import { DIVIDER_TYPES, type DividerType } from "@/shared/lib/divider-type";

import type { TranslationKey } from "@/shared/lib/i18n/dictionaries";

export const DIVIDER_TYPE_LABEL_KEYS: Record<DividerType, TranslationKey> = {
  solid: "dividerLineSolidRounded",
  "solid-square": "dividerLineSolidSquare",
  dashed: "dividerLineDashedRounded",
  dotted: "dividerLineDotted",
  "dash-dot": "dividerLineDashDot",
  double: "dividerLineDouble",
  "custom-shape": "dividerLineCustomShape",
};

export const DIVIDER_TYPE_OPTIONS = DIVIDER_TYPES.map((value) => ({
  value,
  labelKey: DIVIDER_TYPE_LABEL_KEYS[value],
}));
