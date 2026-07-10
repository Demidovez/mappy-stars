export type InspectorSectionId = "layer-settings" | "poster-size";

export type RevealInspectorSectionParams =
  | { elementId: string; sectionId: "layer-settings" }
  | { sectionId: "poster-size" };

export type RevealInspectorSectionRequest = RevealInspectorSectionParams & {
  requestId: number;
};

export type ExportCreditInspectorFeature = "canvas-frame-nine-slice" | "divider-custom-shape" | "poster-size";

export {
  findCanvasFrameNineSliceElementId,
  findCustomShapeDividerElementId,
} from "@/shared/lib/inspector-section-targets";
