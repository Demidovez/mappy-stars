export const THUMB_MAX_EDGE_PX = 256;
export const THUMB_SVG_MAX_EDGE_PX = 512;
export const THUMB_WEBP_QUALITY = 80;
export const PROJECT_THUMB_RASTER_MAX_EDGE_PX = 600;
export const PROJECT_THUMB_WEBP_MAX_EDGE_PX = 600;
export const TEMPLATE_THUMB_MAX_EDGE_PX = PROJECT_THUMB_WEBP_MAX_EDGE_PX;
export const TEMPLATE_PREVIEW_MAX_EDGE_PX = 1600;

type GenerateThumbOptions = {
  maxEdgePx?: number;
};

export function resolveThumbMaxEdgePx(mimeType: string): number {
  return mimeType === "image/svg+xml" ? THUMB_SVG_MAX_EDGE_PX : THUMB_MAX_EDGE_PX;
}

export async function generateThumbFromBuffer(
  source: Buffer,
  options: GenerateThumbOptions = {},
): Promise<{ buffer: Buffer; heightPx: number; widthPx: number }> {
  // Loaded on demand so importing constants (e.g. in unit tests) does not pull
  // libvips into the same process as jsdom's optional `canvas` binding on macOS.
  const sharp = (await import("sharp")).default;
  const maxEdgePx = options.maxEdgePx ?? THUMB_MAX_EDGE_PX;
  const pipeline = sharp(source, { animated: false, density: 150 }).rotate();
  const metadata = await pipeline.metadata();
  const widthPx = metadata.width;
  const heightPx = metadata.height;

  const thumbBuffer = await pipeline
    .resize(maxEdgePx, maxEdgePx, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: THUMB_WEBP_QUALITY })
    .toBuffer();

  return {
    buffer: thumbBuffer,
    widthPx: typeof widthPx === "number" ? widthPx : 0,
    heightPx: typeof heightPx === "number" ? heightPx : 0,
  };
}
