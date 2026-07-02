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

import type { ProjectRow } from "../types";
import type { EditorElement } from "@/entities/project/types";

export async function renderElement(element: EditorElement, project: ProjectRow): Promise<string> {
  const el = asRenderable(element);

  switch (el.type) {
    case ProjectElementType.StarMap:
      return wrapRotation(el, await renderStarMap(el, project));
    case ProjectElementType.Date:
      return wrapRotation(el, renderDate(el));
    case ProjectElementType.Divider:
      return wrapRotation(el, await renderDivider(el, project));
    case ProjectElementType.Text:
      return wrapRotation(el, renderText(el));
    case ProjectElementType.Coordinates:
      return wrapRotation(el, renderCoordinates(el));
    case ProjectElementType.CanvasFrame:
      return renderCanvasFrame(el);
    case ProjectElementType.Image:
      return wrapRotation(el, await renderUserImage(el, project));
    default:
      return "";
  }
}
