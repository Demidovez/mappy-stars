import {
  buildDividerRenderSpec,
  coerceDividerPattern,
  coerceDividerType,
  dividerRenderSpecToSvg,
} from "@/shared/lib/divider-type";

import { clampOpacity, escapeAttribute, stringifyConfigField } from "../svg-helpers";

import type { RenderableElement } from "./types";

export function renderDivider(element: RenderableElement): string {
  const color = escapeAttribute(stringifyConfigField(element.config.color, "#000000"));
  const opacity = clampOpacity(Number(element.config.opacity ?? 100));
  const dividerType = coerceDividerType(element.config.type);

  const spec = buildDividerRenderSpec(
    dividerType,
    element.width,
    element.height,
    coerceDividerPattern(element.config.pattern),
  );

  return dividerRenderSpecToSvg(spec, color, opacity, element.x, element.y);
}
