import type { Rect } from "./geometry";
import type { LayoutResult, Paint, Placement } from "./types";

/**
 * A part resolved to renderable SVG. `inner` is the source body with its root `<svg>` stripped and paint
 * normalized to `currentColor` (so a single ancestor `color` tints it). `viewBox` is the source-unit box the
 * body is authored in. Resolution (loading builtin/user SVGs, tinting legacy assets) happens upstream so the
 * renderer stays pure and synchronous — usable identically on the server (resvg) and client.
 */
export interface ResolvedPart {
  inner: string;
  viewBox: Rect;
}

export interface RenderFrameOptions {
  /** Value bound to `currentColor` for the whole frame. */
  color?: string;
  /** 0..1 applied to the whole frame. */
  opacity?: number;
  /** Decimal places for emitted coordinates (smaller strings, stable snapshots). Default 3. */
  precision?: number;
}

function round(value: number, precision: number): number {
  const f = 10 ** precision;

  return Math.round(value * f) / f;
}

function isDegenerate(rect: Rect): boolean {
  return !(rect.width > 0 && rect.height > 0);
}

/** Transform list that applies a placement's rotation then per-axis flips about the dest centre. */
function transformFor(placement: Placement, precision: number): string {
  const { dest, rotation, flipX, flipY } = placement;
  const n = (v: number): number => round(v, precision);
  const parts: string[] = [];

  if (rotation) {
    parts.push(`rotate(${n(rotation)} ${n(dest.x + dest.width / 2)} ${n(dest.y + dest.height / 2)})`);
  }

  if (flipX) {
    parts.push(`translate(${n(2 * dest.x + dest.width)} 0) scale(-1 1)`);
  }

  if (flipY) {
    parts.push(`translate(0 ${n(2 * dest.y + dest.height)}) scale(1 -1)`);
  }

  return parts.join(" ");
}

function placementPaintAttrs(paint: Paint): string {
  const attrs: string[] = [];

  if (paint.fill !== undefined) {
    attrs.push(`color="${paint.fill}"`);
  }

  if (paint.opacity !== undefined) {
    attrs.push(`opacity="${paint.opacity}"`);
  }

  return attrs.join(" ");
}

/**
 * Serialize a {@link LayoutResult} to an SVG string. Every distinct part is emitted once as a `<g>` in
 * `<defs>`; each placement is a `<use>` of that group inside a nested `<svg viewBox=source>` viewport that
 * windows and scales the source into the destination box — the geometry appears once and is referenced N
 * times (§7). resvg-js renders this identically to inline fragments (validated in the Phase 0 PoC).
 */
export function renderFrameSvg(
  layout: LayoutResult,
  parts: Record<string, ResolvedPart>,
  options: RenderFrameOptions = {},
): string {
  const precision = options.precision ?? 3;
  const n = (v: number): number => round(v, precision);
  // Dedup defs by body content: parts sharing identical inner SVG (e.g. a 9-slice sheet windowed into
  // eight regions) collapse to a single <g>, referenced by every placement that windows into it.
  const idByInner = new Map<string, string>();
  const idByPart = new Map<string, string>();
  const renderable: Placement[] = [];

  for (const placement of layout.placements) {
    const resolved = parts[placement.partId];

    if (isDegenerate(placement.dest) || !resolved) {
      continue;
    }

    let id = idByInner.get(resolved.inner);

    if (id === undefined) {
      id = `fe-p${idByInner.size}`;
      idByInner.set(resolved.inner, id);
    }

    idByPart.set(placement.partId, id);
    renderable.push(placement);
  }

  const defs = [...idByInner.entries()].map(([inner, id]) => `<g id="${id}">${inner}</g>`).join("");

  const body = [...renderable]
    .sort((a, b) => a.z - b.z)
    .map((placement) => {
      const id = idByPart.get(placement.partId);
      const { dest, source } = placement;
      const viewBox = `${n(source.x)} ${n(source.y)} ${n(source.width)} ${n(source.height)}`;

      const fragment =
        `<svg x="${n(dest.x)}" y="${n(dest.y)}" width="${n(dest.width)}" height="${n(dest.height)}"` +
        ` viewBox="${viewBox}" preserveAspectRatio="none" overflow="hidden">` +
        `<use href="#${id}" xlink:href="#${id}"/></svg>`;

      const transform = transformFor(placement, precision);
      const paintAttrs = placementPaintAttrs(placement.paint);
      const wrapped = transform ? `<g transform="${transform}">${fragment}</g>` : fragment;

      return paintAttrs ? `<g ${paintAttrs}>${wrapped}</g>` : wrapped;
    })
    .join("");

  const rootAttrs = [
    'xmlns="http://www.w3.org/2000/svg"',
    'xmlns:xlink="http://www.w3.org/1999/xlink"',
    `viewBox="0 0 ${n(layout.width)} ${n(layout.height)}"`,
    'width="100%"',
    'height="100%"',
    'preserveAspectRatio="none"',
    options.color !== undefined ? `color="${options.color}"` : "",
    options.opacity !== undefined ? `opacity="${options.opacity}"` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return `<svg ${rootAttrs}><defs>${defs}</defs>${body}</svg>`;
}
