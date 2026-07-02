import { coerceDividerPattern, DEFAULT_DIVIDER_PATTERN, type DividerPattern } from "./divider-pattern";

export const DIVIDER_TYPES = [
  "solid",
  "solid-square",
  "dashed",
  "dotted",
  "dash-dot",
  "double",
  "custom-shape",
] as const;

export type DividerType = (typeof DIVIDER_TYPES)[number];

export type DividerStrokeLine = {
  strokeWidth: number;
  x1: number;
  x2: number;
  y1: number;
  y2: number;
  strokeDasharray?: string;
  strokeLinecap?: "butt" | "round";
};

export type DividerRenderSpec =
  | { h: number; kind: "fill-rect"; rx: number; w: number }
  | { kind: "stroke-lines"; lines: DividerStrokeLine[] };

export function isDividerType(value: unknown): value is DividerType {
  return typeof value === "string" && (DIVIDER_TYPES as readonly string[]).includes(value);
}

export function coerceDividerType(value: unknown): DividerType {
  return isDividerType(value) ? value : "solid";
}

export function isDividerCustomShapeType(type: unknown): boolean {
  return coerceDividerType(type) === "custom-shape";
}

export function buildDividerRenderSpec(
  dividerType: DividerType,
  w: number,
  h: number,
  patternInput: DividerPattern = DEFAULT_DIVIDER_PATTERN,
): DividerRenderSpec {
  const pattern = coerceDividerPattern(patternInput);
  const width = Math.max(1, w);
  const height = Math.max(1, h);
  const strokeWidth = height;
  const capRadius = Math.min(width, height) / 2;
  const x1 = capRadius;
  const x2 = width - capRadius;
  const centerY = height / 2;

  if (dividerType === "solid") {
    return {
      kind: "fill-rect",
      w: width,
      h: height,
      rx: capRadius * (pattern.cornerRadius / 100),
    };
  }

  if (dividerType === "solid-square") {
    return { kind: "fill-rect", w: width, h: height, rx: 0 };
  }

  if (dividerType === "double") {
    const lineStroke = Math.max(1, height * (pattern.lineWeight / 100));
    const gap = Math.max(1, height * (pattern.lineGap / 100));
    const stackHeight = 2 * lineStroke + gap;
    const top = (height - stackHeight) / 2;
    const firstCenterY = top + lineStroke / 2;
    const secondCenterY = top + lineStroke + gap + lineStroke / 2;

    return {
      kind: "stroke-lines",
      lines: [
        {
          x1,
          y1: firstCenterY,
          x2,
          y2: firstCenterY,
          strokeWidth: lineStroke,
          strokeLinecap: "round",
        },
        {
          x1,
          y1: secondCenterY,
          x2,
          y2: secondCenterY,
          strokeWidth: lineStroke,
          strokeLinecap: "round",
        },
      ],
    };
  }

  const dash = Math.max(3, width * (pattern.dashLength / 100));
  const gap = Math.max(2, dash * (pattern.gap / 100));
  const dotGap = Math.max(2, strokeWidth * (pattern.gap / 100));
  const dot = Math.max(2, strokeWidth * (pattern.dotSize / 100));

  if (dividerType === "dashed") {
    return {
      kind: "stroke-lines",
      lines: [
        {
          x1,
          y1: centerY,
          x2,
          y2: centerY,
          strokeWidth,
          strokeDasharray: `${dash} ${gap}`,
          strokeLinecap: "round",
        },
      ],
    };
  }

  if (dividerType === "dotted") {
    return {
      kind: "stroke-lines",
      lines: [
        {
          x1,
          y1: centerY,
          x2,
          y2: centerY,
          strokeWidth,
          strokeDasharray: `0 ${dotGap}`,
          strokeLinecap: "round",
        },
      ],
    };
  }

  return {
    kind: "stroke-lines",
    lines: [
      {
        x1,
        y1: centerY,
        x2,
        y2: centerY,
        strokeWidth,
        strokeDasharray: `${dash} ${gap} ${dot} ${gap}`,
        strokeLinecap: "round",
      },
    ],
  };
}

export function dividerRenderSpecToSvg(
  spec: DividerRenderSpec,
  color: string,
  opacity: number,
  offsetX = 0,
  offsetY = 0,
): string {
  if (spec.kind === "fill-rect") {
    return `
      <rect
        x="${offsetX}"
        y="${offsetY}"
        width="${spec.w}"
        height="${spec.h}"
        rx="${spec.rx}"
        ry="${spec.rx}"
        fill="${color}"
        opacity="${opacity}"
      />
    `.trim();
  }

  return spec.lines
    .map((line) => {
      const dash = line.strokeDasharray ? ` stroke-dasharray="${line.strokeDasharray}"` : "";
      const linecap = line.strokeLinecap ? ` stroke-linecap="${line.strokeLinecap}"` : "";

      return `
        <line
          x1="${offsetX + line.x1}"
          y1="${offsetY + line.y1}"
          x2="${offsetX + line.x2}"
          y2="${offsetY + line.y2}"
          stroke="${color}"
          stroke-width="${line.strokeWidth}"
          opacity="${opacity}"${dash}${linecap}
        />
      `.trim();
    })
    .join("\n");
}

export type { DividerPattern } from "./divider-pattern";
export {
  coerceDividerPattern,
  DEFAULT_DIVIDER_PATTERN,
  DIVIDER_PATTERN_FIELDS_BY_TYPE,
  DIVIDER_PATTERN_FIELD_LIMITS,
} from "./divider-pattern";
export type { DividerPatternField } from "./divider-pattern";
