export const CONTACT_FORM_ORIGIN_VALUES = [
  "canvas_frame_shape_request",
  "divider_shape_request",
  "editor",
  "error_page",
  "home",
  "star_map_frame_request",
] as const;

export type ContactFormOrigin = (typeof CONTACT_FORM_ORIGIN_VALUES)[number];

const ORIGIN_LABELS: Record<ContactFormOrigin, string> = {
  canvas_frame_shape_request: "Canvas frame shape request",
  divider_shape_request: "Divider shape request",
  editor: "Editor",
  error_page: "Error page",
  home: "Home page",
  star_map_frame_request: "Star map frame request",
};

const ORIGIN_FIELD_LABEL = "Opened from";

export function formatContactFormOriginField(
  origin: ContactFormOrigin | undefined,
): null | { label: string; value: string } {
  if (!origin) {
    return null;
  }

  return {
    label: ORIGIN_FIELD_LABEL,
    value: ORIGIN_LABELS[origin],
  };
}
