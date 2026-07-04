function isUnknownThumbStorageFileIdColumnError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return message.includes("thumbstoragefileid") && message.includes("unknown attribute");
}

/**
 * How long to keep treating the column as unsupported after a failed write before probing
 * again. Without this, a single failure on a not-yet-migrated environment would disable
 * thumb-id persistence for the entire process lifetime — so after the column is added
 * (bootstrap/migration), thumbnails would keep regenerating and files would orphan until a
 * full restart (M11).
 */
const RECHECK_AFTER_MS = 5 * 60 * 1000;

/** Timestamp until which the column is assumed missing; 0 means "assume present". */
let unsupportedUntil = 0;

export function isThumbStorageFileIdColumnSupported(): boolean {
  return Date.now() >= unsupportedUntil;
}

export function markThumbStorageFileIdColumnUnsupported(error: unknown): boolean {
  if (!isUnknownThumbStorageFileIdColumnError(error)) {
    return false;
  }

  // Log only on the transition into the unsupported window, not on every retry.
  if (Date.now() >= unsupportedUntil) {
    console.warn(
      "[user-images] Appwrite table user_images is missing optional column thumbStorageFileId; " +
        `thumb ids will not be persisted. Re-checking in ${Math.round(RECHECK_AFTER_MS / 60000)} min.`,
    );
  }

  unsupportedUntil = Date.now() + RECHECK_AFTER_MS;

  return true;
}
