import { galleryImageExtension } from "@/shared/lib/gallery-list-view";
import { looksLikeSvgFromBlob } from "@/shared/lib/looks-like-svg";

import type { UserImageSummary } from "@/shared/api/types";

export const GALLERY_UPLOAD_ACCEPT_ALL = "image/jpeg,image/png,image/webp,image/gif,image/svg+xml,.svg";

export const GALLERY_UPLOAD_ACCEPT_SVG = "image/svg+xml,.svg";

export function galleryUploadAcceptForAllowedTypeExtensions(allowedTypeExtensions?: readonly string[]): string {
  if (!allowedTypeExtensions?.length) {
    return GALLERY_UPLOAD_ACCEPT_ALL;
  }

  if (allowedTypeExtensions.length === 1 && allowedTypeExtensions[0] === "svg") {
    return GALLERY_UPLOAD_ACCEPT_SVG;
  }

  const parts = allowedTypeExtensions.flatMap((extension) => [
    `image/${extension === "jpg" ? "jpeg" : extension}`,
    `.${extension}`,
  ]);

  return parts.join(",");
}

export function filterGalleryImagesByAllowedTypeExtensions(
  images: UserImageSummary[],
  allowedTypeExtensions?: readonly string[],
): UserImageSummary[] {
  if (!allowedTypeExtensions?.length) {
    return images;
  }

  const allowed = new Set(allowedTypeExtensions);

  return images.filter((image) => allowed.has(galleryImageExtension(image.mimeType)));
}

export async function filterGalleryUploadFilesByAllowedTypeExtensions(
  files: File[],
  allowedTypeExtensions?: readonly string[],
): Promise<{ accepted: File[]; rejectedCount: number }> {
  if (!allowedTypeExtensions?.length) {
    return { accepted: files, rejectedCount: 0 };
  }

  if (allowedTypeExtensions.length === 1 && allowedTypeExtensions[0] === "svg") {
    const checks = await Promise.all(
      files.map(async (file) => ({
        file,
        ok: await looksLikeSvgFromBlob(file),
      })),
    );

    const accepted = checks.filter((entry) => entry.ok).map((entry) => entry.file);

    return { accepted, rejectedCount: files.length - accepted.length };
  }

  const allowed = new Set(allowedTypeExtensions);
  const accepted = files.filter((file) => allowed.has(galleryImageExtension(file.type)));

  return { accepted, rejectedCount: files.length - accepted.length };
}

export function galleryRestrictsTypeExtensions(allowedTypeExtensions?: readonly string[]): boolean {
  return Boolean(allowedTypeExtensions?.length);
}
