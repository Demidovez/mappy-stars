import sharp from "sharp";

export const THUMB_MAX_EDGE_PX = 256;
export const THUMB_WEBP_QUALITY = 80;

export async function generateThumbFromBuffer(
  source: Buffer,
): Promise<{ buffer: Buffer; heightPx: number; widthPx: number }> {
  const pipeline = sharp(source, { animated: false, density: 150 }).rotate();
  const metadata = await pipeline.metadata();
  const widthPx = metadata.width;
  const heightPx = metadata.height;

  const thumbBuffer = await pipeline
    .resize(THUMB_MAX_EDGE_PX, THUMB_MAX_EDGE_PX, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: THUMB_WEBP_QUALITY })
    .toBuffer();

  return {
    buffer: thumbBuffer,
    widthPx: typeof widthPx === "number" ? widthPx : 0,
    heightPx: typeof heightPx === "number" ? heightPx : 0,
  };
}
