import { type PointerEvent as ReactPointerEvent } from "react";

import { type EditorElement, type EditorProject } from "@/entities/project";

import { CANVAS_FRAME } from "../utils/constants";

import { CanvasFramePreview } from "./CanvasFramePreview";
import { CoordinatesPreview } from "./CoordinatesPreview";
import { DatePreview } from "./DatePreview";
import { DividerPreview } from "./DividerPreview";
import { ImagePreview } from "./ImagePreview";
import { StarMapPreview } from "./StarMapPreview";
import { TextPreview } from "./TextPreview";

export function renderElementPreview(
  element: EditorElement,
  project: EditorProject,
  isAuthenticated: boolean,
  layoutZoom: number,
  guestToken: null | string = null,
  onCanvasFrameStrokePointerDown?: (event: ReactPointerEvent<SVGElement>) => void,
) {
  switch (element.type) {
    case "star-map":
      return (
        <StarMapPreview
          element={element}
          guestToken={guestToken}
          isAuthenticated={isAuthenticated}
          layoutZoom={layoutZoom}
          posterHeight={project.config.height}
          posterWidth={project.config.width}
          projectId={project.id}
        />
      );
    case "date":
      return <DatePreview element={element} elements={project.config.elements} layoutZoom={layoutZoom} />;
    case "divider":
      return <DividerPreview element={element} isAuthenticated={isAuthenticated} />;
    case CANVAS_FRAME:
      return (
        <CanvasFramePreview
          element={element}
          onStrokePointerDown={onCanvasFrameStrokePointerDown}
          posterHeight={project.config.height}
          posterWidth={project.config.width}
        />
      );
    case "text":
      return <TextPreview element={element} layoutZoom={layoutZoom} />;
    case "coordinates":
      return <CoordinatesPreview element={element} elements={project.config.elements} layoutZoom={layoutZoom} />;
    case "image":
      return <ImagePreview element={element} isAuthenticated={isAuthenticated} />;
  }
}
