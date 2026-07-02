import type { DividerType } from "./divider-type";

export type DividerPatternField = "cornerRadius" | "dashLength" | "dotSize" | "gap" | "lineGap" | "lineWeight";

export interface DividerPattern {
  /** solid: corner roundness 0–100 (% of max pill radius). */
  cornerRadius: number;
  /** dashed / dash-dot: dash length as % of element width. */
  dashLength: number;
  /** dash-dot: dot diameter as % of line thickness. */
  dotSize: number;
  /** dashed / dotted / dash-dot: spacing scale (% of dash length or stroke width). */
  gap: number;
  /** double: gap between lines as % of element height. */
  lineGap: number;
  /** double: each line thickness as % of element height. */
  lineWeight: number;
}

export const DEFAULT_DIVIDER_PATTERN: DividerPattern = {
  cornerRadius: 100,
  dashLength: 8,
  gap: 45,
  dotSize: 35,
  lineWeight: 30,
  lineGap: 20,
};

export const DIVIDER_PATTERN_FIELDS_BY_TYPE: Record<DividerType, DividerPatternField[]> = {
  solid: ["cornerRadius"],
  "solid-square": [],
  dashed: ["dashLength", "gap"],
  dotted: ["gap"],
  "dash-dot": ["dashLength", "gap", "dotSize"],
  double: ["lineWeight", "lineGap"],
  "custom-shape": [],
};

export const DIVIDER_PATTERN_FIELD_LIMITS: Record<
  DividerPatternField,
  { defaultValue: number; max: number; min: number }
> = {
  cornerRadius: { min: 0, max: 100, defaultValue: DEFAULT_DIVIDER_PATTERN.cornerRadius },
  dashLength: { min: 2, max: 40, defaultValue: DEFAULT_DIVIDER_PATTERN.dashLength },
  gap: { min: 10, max: 200, defaultValue: DEFAULT_DIVIDER_PATTERN.gap },
  dotSize: { min: 10, max: 100, defaultValue: DEFAULT_DIVIDER_PATTERN.dotSize },
  lineWeight: { min: 15, max: 45, defaultValue: DEFAULT_DIVIDER_PATTERN.lineWeight },
  lineGap: { min: 5, max: 60, defaultValue: DEFAULT_DIVIDER_PATTERN.lineGap },
};

function clampPatternField(field: DividerPatternField, value: unknown): number {
  const { min, max, defaultValue } = DIVIDER_PATTERN_FIELD_LIMITS[field];

  if (typeof value !== "number" || !Number.isFinite(value)) {
    return defaultValue;
  }

  return Math.min(max, Math.max(min, Math.round(value)));
}

export function coerceDividerPattern(raw: unknown): DividerPattern {
  const source = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};

  return {
    cornerRadius: clampPatternField("cornerRadius", source.cornerRadius),
    dashLength: clampPatternField("dashLength", source.dashLength),
    gap: clampPatternField("gap", source.gap),
    dotSize: clampPatternField("dotSize", source.dotSize),
    lineWeight: clampPatternField("lineWeight", source.lineWeight),
    lineGap: clampPatternField("lineGap", source.lineGap),
  };
}
