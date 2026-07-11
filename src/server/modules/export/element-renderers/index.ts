import { ProjectElementType } from "@/server/modules/common/enums";

import { wrapRotation } from "../svg-helpers";

import { renderCanvasFrame } from "./render-canvas-frame";
import { renderCoordinates } from "./render-coordinates";
import { renderDate } from "./render-date";
import { renderDivider } from "./render-divider";
import { renderUserImage } from "./render-image";
import { renderStarMap } from "./render-star-map";
import { renderText } from "./render-text";
import { asRenderable } from "./types";

import type { ExportFontRegistry } from "../export-font-registry";
import type { ProjectRow } from "../types";
import type { EditorElement } from "@/entities/project/types";

export async function renderElement(
  element: EditorElement,
  project: ProjectRow,
  fonts: ExportFontRegistry,
): Promise<string> {
  const el = asRenderable(element);

  switch (el.type) {
    case ProjectElementType.StarMap:
      return wrapRotation(el, await renderStarMap(el, project));
    case ProjectElementType.Date:
      return wrapRotation(el, renderDate(el, fonts, project.config.elements));
    case ProjectElementType.Divider:
      return wrapRotation(el, await renderDivider(el, project));
    case ProjectElementType.Text:
      return wrapRotation(el, renderText(el, fonts));
    case ProjectElementType.Coordinates:
      return wrapRotation(el, renderCoordinates(el, fonts, project.config.elements));
    case ProjectElementType.CanvasFrame:
      return wrapRotation(el, await renderCanvasFrame(el));
    case ProjectElementType.Image:
      return wrapRotation(el, await renderUserImage(el, project));
    default:
      return "";
  }
}
