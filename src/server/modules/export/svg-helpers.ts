import type { EditorElement } from "@/entities/project/types";

type RenderableElement = Omit<EditorElement, "config"> & { config: Record<string, unknown> };

export function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function escapeAttribute(value: string): string {
  return escapeText(value).replace(/"/g, "&quot;");
}

export function stringifyConfigField(value: unknown, fallback: string): string {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return fallback;
}

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 50) || "poster"
  );
}

export function clampOpacity(value: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }

  const t = Math.min(100, Math.max(0, value)) / 100;

  return Math.round(t * 1000) / 1000;
}

export function getTextAnchor(
  element: RenderableElement,
  align: string,
): { anchor: "end" | "middle" | "start"; x: number } {
  if (align === "left") {
    return { anchor: "start", x: element.x };
  }

  if (align === "right") {
    return { anchor: "end", x: element.x + element.width };
  }

  return { anchor: "middle", x: element.x + element.width / 2 };
}

export function wrapRotation(element: RenderableElement, content: string): string {
  if (!element.rotation) {
    return content;
  }

  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;

  return `<g transform="rotate(${element.rotation} ${cx} ${cy})">${content}</g>`;
}

export function formatDateLabel(rawDate: string, format: string): string {
  const date = new Date(rawDate);

  if (Number.isNaN(date.getTime())) {
    return rawDate;
  }

  if (format === "numeric") {
    return new Intl.DateTimeFormat("en-US").format(date);
  }

  if (format === "short") {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(date);
  }

  return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(date);
}

export function starMapRingDashAttributes(
  lineStyle: "dashed" | "dotted" | "solid",
  strokeWidth: number,
): { strokeDasharray?: string; strokeLinecap?: "butt" | "round" } {
  const sw = Math.max(0.5, strokeWidth);

  if (lineStyle === "dashed") {
    return { strokeDasharray: `${3 * sw} ${2 * sw}`, strokeLinecap: "butt" };
  }

  if (lineStyle === "dotted") {
    return { strokeDasharray: `0 ${2 * sw}`, strokeLinecap: "round" };
  }

  return {};
}
