export type InspectorSectionId = "layer-settings" | "poster-size" | "star-map-frame";

export type RevealInspectorSectionParams =
  | { elementId: string; sectionId: "layer-settings" }
  | { elementId: string; sectionId: "star-map-frame" }
  | { sectionId: "poster-size" };

export type RevealInspectorSectionRequest = RevealInspectorSectionParams & {
  requestId: number;
};

export type ExportCreditInspectorFeature =
  | "canvas-frame-nine-slice"
  | "divider-custom-shape"
  | "poster-size"
  | "star-map-custom-frame";

export {
  findCanvasFrameNineSliceElementId,
  findCustomShapeDividerElementId,
  findStarMapCustomFrameElementId,
} from "@/shared/lib/inspector-section-targets";
