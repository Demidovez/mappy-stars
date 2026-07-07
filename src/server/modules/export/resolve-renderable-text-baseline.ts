import { resolveTextStartBaselineY } from "@/shared/lib/text-typography";

import type { TextVerticalAlign } from "@/entities/project/types";

type RenderableTextBox = {
  config: Record<string, unknown>;
  height: number;
  y: number;
};

export function resolveRenderableTextInitialBaselineY(
  element: RenderableTextBox,
  lineCount: number,
  fontSize: number,
  lineHeight: number | undefined,
): number {
  const verticalAlign =
    typeof element.config.verticalAlign === "string" ? (element.config.verticalAlign as TextVerticalAlign) : undefined;

  return resolveTextStartBaselineY(element.y, element.height, fontSize, lineCount, lineHeight, verticalAlign);
}
