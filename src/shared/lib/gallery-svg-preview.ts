/** SVG files at or below this size are shown as originals in the gallery grid. */
export const GALLERY_SVG_ORIGINAL_MAX_BYTES = 150 * 1024;

export function shouldUseOriginalSvgForGalleryPreview(mimeType: string, sizeBytes: number): boolean {
  return mimeType === "image/svg+xml" && sizeBytes > 0 && sizeBytes <= GALLERY_SVG_ORIGINAL_MAX_BYTES;
}
