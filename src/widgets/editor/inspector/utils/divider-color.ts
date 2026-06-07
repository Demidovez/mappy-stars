import { formatHexColor, parseHexColor } from "@/shared/lib/color";

export function dividerInspectorColorValue(hexRgb: string, opacityPercent: number): string {
  const p = parseHexColor(hexRgb);
  const a = Math.min(1, Math.max(0, (opacityPercent ?? 100) / 100));

  if (!p) {
    return formatHexColor(0, 0, 0, a);
  }

  return formatHexColor(p.r, p.g, p.b, a);
}

export function dividerInspectorParseColorChange(next: string): {
  color: string;
  opacity: number;
} {
  const p = parseHexColor(next);

  if (!p) {
    return { color: "#000000", opacity: 100 };
  }

  return {
    color: formatHexColor(p.r, p.g, p.b, 1),
    opacity: Math.min(100, Math.max(0, Math.round(p.a * 100))),
  };
}
