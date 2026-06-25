import * as path from "node:path";

const FORBIDDEN_CHARS = new Set(["<", ">", ":", '"', "/", "\\", "|", "?", "*"]);
const DISPLAY_NAME_MAX_LENGTH = 200;

function cleanBasenameChars(value: string): string {
  return [...value]
    .map((ch) => {
      const code = ch.charCodeAt(0);

      if (code < 32 || code === 127 || FORBIDDEN_CHARS.has(ch)) {
        return "_";
      }

      return ch;
    })
    .join("")
    .slice(0, DISPLAY_NAME_MAX_LENGTH);
}

/** Sanitize an uploaded file name (basename only, extension stripped). */
export function sanitizeDisplayNameFromUpload(originalName: string): string {
  const base = path.basename(originalName).trim();
  const withoutExt = base.replace(/\.[^.]+$/, "");
  const cleaned = cleanBasenameChars(withoutExt);

  return cleaned.length > 0 ? cleaned : "Image";
}

/** Sanitize a user-entered basename (no extension). */
export function sanitizeDisplayNameBasename(basename: string): string {
  const cleaned = cleanBasenameChars(basename.trim());

  return cleaned.length > 0 ? cleaned : "Image";
}

export function isValidDisplayNameBasename(basename: string): boolean {
  const trimmed = basename.trim();

  if (trimmed.length === 0 || trimmed.length > DISPLAY_NAME_MAX_LENGTH) {
    return false;
  }

  for (const ch of trimmed) {
    const code = ch.charCodeAt(0);

    if (code < 32 || code === 127 || FORBIDDEN_CHARS.has(ch)) {
      return false;
    }
  }

  return true;
}

export const DISPLAY_NAME_BASENAME_MAX_LENGTH = DISPLAY_NAME_MAX_LENGTH;
