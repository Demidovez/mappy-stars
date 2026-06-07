import { clamp, normalizeColor } from "./normalize-primitives";

function normalizeRingFrameRow(item: unknown): null | Record<string, unknown> {
  if (!item || typeof item !== "object") {
    return null;
  }

  const row = item as Record<string, unknown>;
  const id = typeof row.id === "string" && row.id.trim() ? row.id.trim() : "";

  if (!id) {
    return null;
  }

  const name = typeof row.name === "string" && row.name.trim() ? row.name.trim() : id;
  const insetNum = Number(row.inset);
  const inset = Number.isFinite(insetNum) ? Math.round(insetNum) : 0;
  const swNum = Number(row.strokeWidth);
  const strokeWidth = Number.isFinite(swNum) ? clamp(Math.round(swNum), 1, 512) : 2;
  const ls = row.lineStyle;
  const lineStyle = ls === "dashed" || ls === "dotted" || ls === "solid" ? ls : "solid";

  return {
    id,
    name,
    color: normalizeColor(row.color, "#cbd5e1"),
    inset,
    strokeWidth,
    lineStyle,
  };
}

export function normalizeMapRingFrames(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) {
    return [];
  }

  const out: Array<Record<string, unknown>> = [];

  for (const item of value) {
    const row = normalizeRingFrameRow(item);

    if (row) {
      out.push(row);
    }
  }

  return out;
}
