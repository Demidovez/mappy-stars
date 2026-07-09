import { CANVAS_FRAME_TYPES, type CanvasFrameType } from "@/shared/lib/canvas-frame-type";

export const CANVAS_FRAME_TYPE_LABEL_KEYS: Record<CanvasFrameType, string> = {
  solid: "Solid line",
  dashed: "Dashed line",
  dotted: "Dotted line",
  double: "Double line",
  "nine-slice": "Ornate frame",
};

export const CANVAS_FRAME_TYPE_OPTIONS = CANVAS_FRAME_TYPES.map((value) => ({
  value,
  labelKey: CANVAS_FRAME_TYPE_LABEL_KEYS[value],
}));
