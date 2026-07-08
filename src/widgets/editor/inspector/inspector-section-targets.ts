import { coerceDividerType } from "@/shared/lib/divider-type";

import type { EditorElement } from "@/entities/project";

export type InspectorSectionId = "layer-settings" | "poster-size";

export type RevealInspectorSectionParams =
  | { elementId: string; sectionId: "layer-settings" }
  | { sectionId: "poster-size" };

export type RevealInspectorSectionRequest = RevealInspectorSectionParams & {
  requestId: number;
};

export type ExportCreditInspectorFeature = "divider-custom-shape" | "poster-size";

export function findCustomShapeDividerElementId(elements: readonly EditorElement[]): null | string {
  for (const element of elements) {
    if (element.type !== "divider") {
      continue;
    }

    if (coerceDividerType(element.config.type) === "custom-shape") {
      return element.id;
    }
  }

  return null;
}
