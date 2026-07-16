import { STAR_MAP_FRAME_TYPES, type StarMapFrameType } from "@/shared/lib/star-map-frame/frame-config";

export const STAR_MAP_FRAME_TYPE_LABEL_KEYS: Record<StarMapFrameType, string> = {
  none: "None",
  solid: "Solid line",
  double: "Double line",
  dashed: "Dashed line",
  dotted: "Dotted line",
  custom: "Custom frame",
};

export const STAR_MAP_FRAME_TYPE_OPTIONS = STAR_MAP_FRAME_TYPES.map((value) => ({
  value,
  labelKey: STAR_MAP_FRAME_TYPE_LABEL_KEYS[value],
}));
