const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Kept in sync with backend `USER_IMAGE_MAX_BYTES` in `user-images.constants.ts`. */
export const USER_IMAGE_MAX_BYTES = 50 * 1024 * 1024;

export function fileExtensionLabel(mimeType: string) {
  const ext = MIME_TO_EXT[mimeType] ?? mimeType.split("/").pop();

  return ext ? `.${ext}` : "";
}

export function revokePreviewMap(map: Record<string, string>) {
  for (const url of Object.values(map)) {
    URL.revokeObjectURL(url);
  }
}
