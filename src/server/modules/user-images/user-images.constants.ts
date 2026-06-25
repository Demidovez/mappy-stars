import { USER_IMAGE_PLUS_MAX_BYTES } from "./user-images-limits";

/** Absolute maximum upload size per image (Plus plan ceiling). */
export const USER_IMAGE_MAX_BYTES = USER_IMAGE_PLUS_MAX_BYTES;

export const USER_IMAGE_ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
]);

export function extensionForMime(mime: string): null | string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    case "image/gif":
      return "gif";
    case "image/svg+xml":
      return "svg";
    default:
      return null;
  }
}

type MagicByte = null | number;

const MAGIC_BYTES: Record<string, MagicByte[][]> = {
  "image/jpeg": [[0xff, 0xd8, 0xff]],
  "image/png": [[0x89, 0x50, 0x4e, 0x47]],
  "image/gif": [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61],
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
  ],
  // RIFF....WEBP — bytes 4-7 are the little-endian chunk size and vary per file.
  "image/webp": [[0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50]],
};

function looksLikeSvg(buffer: Buffer): boolean {
  if (buffer.length === 0) {
    return false;
  }

  let offset = 0;

  if (buffer.length >= 3 && buffer[0] === 0xef && buffer[1] === 0xbb && buffer[2] === 0xbf) {
    offset = 3;
  }

  const head = buffer
    .subarray(offset, Math.min(buffer.length, offset + 512))
    .toString("utf8")
    .trimStart()
    .toLowerCase();

  return head.startsWith("<svg") || head.startsWith("<?xml") || head.startsWith("<!doctype svg");
}

export function matchesDeclaredMime(buffer: Buffer, mime: string): boolean {
  if (mime === "image/svg+xml") {
    return looksLikeSvg(buffer);
  }

  const signatures = MAGIC_BYTES[mime];

  if (!signatures) {
    return false;
  }

  return signatures.some(
    (signature) =>
      buffer.length >= signature.length && signature.every((byte, index) => byte === null || buffer[index] === byte),
  );
}
