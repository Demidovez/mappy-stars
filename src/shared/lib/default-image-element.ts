/** Public URL for the placeholder shown on image layers before the user picks gallery art. */
export const DEFAULT_IMAGE_ELEMENT_SRC = "/default-image-element.svg";

export const DEFAULT_IMAGE_ELEMENT_FILENAME = "default-image-element.svg";

/** Fit/position controls apply when the layer shows gallery art or the built-in placeholder. */
export function imageLayerSupportsRasterControls(userImageId: string): boolean {
  return Boolean(userImageId.trim()) || Boolean(DEFAULT_IMAGE_ELEMENT_SRC);
}
