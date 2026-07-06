import { googleFontFamilySlug } from "./encode-family";

export const GOOGLE_FONT_PREVIEW_SVG_DIR = "/google-font-previews";

export function googleFontPreviewSvgUrl(family: string): string {
  return `${GOOGLE_FONT_PREVIEW_SVG_DIR}/${googleFontFamilySlug(family)}.svg`;
}
