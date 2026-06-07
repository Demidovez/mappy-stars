import type { UserImageSummary } from "@/shared/api/types";

const USER_IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function extensionFromUserImageMime(mimeType: string): string {
  const key = mimeType.toLowerCase();

  if (USER_IMAGE_MIME_TO_EXT[key]) {
    return USER_IMAGE_MIME_TO_EXT[key];
  }

  const sub = mimeType.includes("/") ? mimeType.split("/").pop() : null;

  if (sub === "jpeg") {
    return "jpg";
  }

  return sub && /^[a-z0-9]{2,8}$/i.test(sub) ? sub.toLowerCase() : "jpg";
}

/** `displayName` is a basename; append extension from `mimeType` (aligned with gallery). */
export function userImageFileNameWithExt(
  displayName: string | undefined,
  mimeType: string | undefined,
  fallbackBase: string,
): string {
  const ext = extensionFromUserImageMime(mimeType && mimeType.length > 0 ? mimeType : "image/jpeg");
  const raw = (displayName?.trim() || fallbackBase).replace(/\.(jpe?g|png|gif|webp)$/i, "");

  return `${raw}.${ext}`;
}

export function userImageDisplayFileLabelFromSummary(
  found: UserImageSummary | undefined,
  fallbackBase: string,
): string {
  return userImageFileNameWithExt(found?.displayName, found?.mimeType, fallbackBase);
}

const MIDDLE_ELLIPSIS = "...";

/**
 * Keeps start of basename and end (before extension) + full extension, e.g.
 * `VeryLongName...23.jpg`.
 */
export function middleEllipsisFileName(full: string, maxChars: number): string {
  if (maxChars < 8 || full.length <= maxChars) {
    return full;
  }

  const lastDot = full.lastIndexOf(".");
  const extPart = lastDot >= 0 ? full.slice(lastDot) : "";
  const base = lastDot >= 0 ? full.slice(0, lastDot) : full;
  const maxBaseChars = maxChars - extPart.length - MIDDLE_ELLIPSIS.length;

  if (maxBaseChars < 2) {
    return `${full.slice(0, Math.max(1, maxChars - MIDDLE_ELLIPSIS.length))}${MIDDLE_ELLIPSIS}`;
  }

  if (base.length <= maxBaseChars) {
    return `${base}${extPart}`;
  }

  const tailLen = Math.max(1, Math.floor(maxBaseChars / 2));

  let headLen = maxBaseChars - tailLen;

  if (headLen < 1) {
    headLen = 1;
  }

  if (headLen + tailLen >= base.length) {
    return `${base.slice(0, headLen)}${MIDDLE_ELLIPSIS}${extPart}`;
  }

  return `${base.slice(0, headLen)}${MIDDLE_ELLIPSIS}${base.slice(-tailLen)}${extPart}`;
}
