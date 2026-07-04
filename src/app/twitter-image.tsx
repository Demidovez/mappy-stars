import { createOgImageResponse, OG_IMAGE_CONTENT_TYPE, OG_IMAGE_SIZE } from "@/shared/lib/og/create-og-image";
import { buildOgImageContent } from "@/shared/lib/og/og-image-content";

export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export function generateImageMetadata() {
  const content = buildOgImageContent();

  return [
    {
      alt: content.alt,
      contentType: OG_IMAGE_CONTENT_TYPE,
      id: "default",
      size: OG_IMAGE_SIZE,
    },
  ];
}

export default function Image() {
  const content = buildOgImageContent();

  return createOgImageResponse(content);
}
