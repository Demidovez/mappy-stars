import {
  createOgImageResponse,
  getOgImageContent,
  OG_IMAGE_CONTENT_TYPE,
  OG_IMAGE_SIZE,
} from "@/shared/lib/og/create-og-image";

export const alt = "Mappy Stars — personalized star map posters";
export const size = OG_IMAGE_SIZE;
export const contentType = OG_IMAGE_CONTENT_TYPE;

export default async function Image() {
  const content = await getOgImageContent();

  return createOgImageResponse(content);
}
