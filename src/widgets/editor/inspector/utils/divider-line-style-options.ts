import { DIVIDER_LINE_STYLES, type DividerLineStyle } from "@/shared/lib/divider-line-style";

import type { TranslationKey } from "@/shared/lib/i18n/dictionaries";

export const DIVIDER_LINE_STYLE_LABEL_KEYS: Record<DividerLineStyle, TranslationKey> = {
  solid: "dividerLineSolidRounded",
  "solid-square": "dividerLineSolidSquare",
  dashed: "dividerLineDashedRounded",
  dotted: "dividerLineDotted",
  "dash-dot": "dividerLineDashDot",
  double: "dividerLineDouble",
};

export const DIVIDER_LINE_STYLE_OPTIONS = DIVIDER_LINE_STYLES.map((value) => ({
  value,
  labelKey: DIVIDER_LINE_STYLE_LABEL_KEYS[value],
}));
