import * as Sentry from "@sentry/nextjs";

import { getStarMapSvgWithOverrides } from "@/server/modules/projects/star-map-service";
import { coerceStarMapShape } from "@/shared/lib/star-map-config";
import {
  buildStarMapCustomFrameSvg,
  starMapCustomFrameTargetBox,
} from "@/shared/lib/star-map-frame/build-star-map-frame-custom-svg";
import {
  buildStarMapFrameLineSpec,
  starMapFrameSpecToSvg,
} from "@/shared/lib/star-map-frame/build-star-map-frame-spec";
import { resolveRenderableStarMapCustomFrame } from "@/shared/lib/star-map-frame/catalog";
import { coerceStarMapFrameConfig, type StarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";

import { readStarMapFrameSvgFile } from "../star-map-frame-assets";
import { clampOpacity, escapeAttribute } from "../svg-helpers";

import type { ProjectRow } from "../types";
import type { RenderableElement } from "./types";
import type { StarMapShape } from "@/shared/lib/star-map-config";

/**
 * Frame markup in element-local coordinates, translated to the element position.
 * A missing custom-frame asset renders the map without its frame (no placeholder — a gray slab
 * over the star map is worse than a missing decorative ring) and reports loudly to Sentry,
 * because in that scenario the user has already been charged the custom-frame addon.
 */
async function renderStarMapFrame(
  element: RenderableElement,
  shape: StarMapShape,
  frame: StarMapFrameConfig,
): Promise<string> {
  if (frame.type === "none") {
    return "";
  }

  const color = escapeAttribute(frame.color);

  if (frame.type === "custom") {
    const customFrame = resolveRenderableStarMapCustomFrame(frame, shape);

    if (!customFrame) {
      // Incompatible with the current map shape (or unknown id): not rendered, not charged.
      return "";
    }

    const box = starMapCustomFrameTargetBox(
      element.width,
      element.height,
      shape,
      frame.offset,
      customFrame.holeFraction,
    );

    if (!box) {
      return "";
    }

    const rawSvg = await readStarMapFrameSvgFile(customFrame.fileName);

    if (!rawSvg) {
      Sentry.captureMessage("star-map frame asset missing at export", {
        level: "error",
        extra: { fileName: customFrame.fileName, frameId: customFrame.id },
      });

      return "";
    }

    return buildStarMapCustomFrameSvg({
      rawSvg,
      color,
      opacityPercent: frame.opacity,
      customParams: frame.custom.params,
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
    });
  }

  const spec = buildStarMapFrameLineSpec(element.width, element.height, shape, frame);

  if (!spec) {
    return "";
  }

  return starMapFrameSpecToSvg(spec, color, clampOpacity(frame.opacity));
}

/** Embeds the map SVG via a data-URL `<image>` — the fallback when it can't be inlined. */
function starMapImageMarkup(svg: string, element: RenderableElement): string {
  const svgDataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

  return `
    <image
      x="${element.x}"
      y="${element.y}"
      width="${element.width}"
      height="${element.height}"
      href="${svgDataUrl}"
      preserveAspectRatio="xMidYMid meet"
    />
  `.trim();
}

/**
 * Splices the generated map SVG into the poster document as a nested `<svg>` viewport
 * instead of a data-URL `<image>`.
 *
 * resvg rasterizes the shapes inside a referenced SVG image but silently drops every
 * `<text>` in it, so the exported map came out with stars and lines but no star- or
 * constellation-name labels (they render fine in the browser preview, which inlines the
 * same SVG). Making the map a real nested `<svg>` keeps those labels in the tree resvg
 * actually shapes text for. The nested viewport (x/y/width/height + preserveAspectRatio)
 * reproduces the old `<image>`'s scale-and-center behavior, and the map's own viewBox
 * clips overflow exactly as the image box did.
 *
 * Returns `null` when the markup isn't a recognizable `<svg>` root, so the caller can
 * fall back to the `<image>` embed rather than emit broken markup.
 */
function inlineStarMapSvg(svg: string, element: RenderableElement): null | string {
  const body = svg
    .replace(/^﻿/, "")
    .replace(/^\s*<\?xml[^>]*\?>\s*/i, "")
    .replace(/^\s*<!DOCTYPE[^>]*>\s*/i, "")
    .trimStart();

  const openTag = body.match(/^<svg\b[^>]*>/i)?.[0];

  if (!openTag) {
    return null;
  }

  // Strip the viewport attributes we override; keep viewBox and everything else intact.
  const hasViewBox = /\sviewBox\s*=/i.test(openTag);
  const width = openTag.match(/\swidth\s*=\s*["']([^"']*)["']/i)?.[1];
  const height = openTag.match(/\sheight\s*=\s*["']([^"']*)["']/i)?.[1];

  const attrs = openTag
    .slice(4, -1)
    .replace(/\s(?:x|y|width|height|preserveAspectRatio)\s*=\s*"[^"]*"/gi, "")
    .replace(/\s(?:x|y|width|height|preserveAspectRatio)\s*=\s*'[^']*'/gi, "");

  // Without a viewBox the map's internal coordinates wouldn't scale into the element box,
  // so synthesize one from its intrinsic width/height when the engine didn't emit one.
  const viewBox = !hasViewBox && width && height ? ` viewBox="0 0 ${width} ${height}"` : "";

  const positioned =
    `<svg${attrs}${viewBox} x="${element.x}" y="${element.y}"` +
    ` width="${element.width}" height="${element.height}" preserveAspectRatio="xMidYMid meet">`;

  return positioned + body.slice(openTag.length);
}

export async function renderStarMap(element: RenderableElement, project: ProjectRow): Promise<string> {
  const svg = await getStarMapSvgWithOverrides(project.id, "", element.config);
  const mapMarkup = inlineStarMapSvg(svg, element) ?? starMapImageMarkup(svg, element);
  const shape = coerceStarMapShape(element.config.shape);

  const frame = coerceStarMapFrameConfig(element.config.frame, {
    fallbackColor: typeof element.config.starColor === "string" ? element.config.starColor : undefined,
    mapWidth: typeof element.config.width === "number" ? element.config.width : undefined,
  });

  const frameMarkup = await renderStarMapFrame(element, shape, frame);

  if (!frameMarkup) {
    return mapMarkup;
  }

  // Frame geometry is element-local; rotation is applied by wrapRotation around the whole group.
  return `${mapMarkup}\n<g transform="translate(${element.x} ${element.y})">${frameMarkup}</g>`;
}
