export const SubscriptionTier = {
  Free: "FREE",
  Plus: "PLUS",
  Pro: "PRO",
} as const;
export type SubscriptionTier =
  (typeof SubscriptionTier)[keyof typeof SubscriptionTier];

export const ProjectElementType = {
  StarMap: "star-map",
  Date: "date",
  Divider: "divider",
  Text: "text",
  Coordinates: "coordinates",
  CanvasFrame: "canvas-frame",
  Image: "image",
} as const;
export type ProjectElementType =
  (typeof ProjectElementType)[keyof typeof ProjectElementType];

export const PROJECT_ELEMENT_TYPES = Object.values(
  ProjectElementType,
) as ProjectElementType[];
