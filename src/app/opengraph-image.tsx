import {
  buildOgImageContent,
  createOgImageResponse,
  getOgImageContent,
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
} from "@/shared/lib/og/create-og-image";

export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export function generateImageMetadata() {
  const content = buildOgImageContent("en");

  return [
    {
      alt: content.alt,
      id: "default",
    },
  ];
}

export default async function Image() {
  const content = await getOgImageContent();

  return createOgImageResponse(content);
}
