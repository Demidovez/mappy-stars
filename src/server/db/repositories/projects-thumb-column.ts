function isUnknownOptionalProjectColumnError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  return (
    (message.includes("thumbstoragefileid") ||
      message.includes("thumbcontentsignature") ||
      message.includes("lastsavedat")) &&
    message.includes("unknown attribute")
  );
}

const RECHECK_AFTER_MS = 5 * 60 * 1000;

let unsupportedUntil = 0;

export function isProjectThumbColumnSupported(): boolean {
  return Date.now() >= unsupportedUntil;
}

export function markProjectThumbColumnUnsupported(error: unknown): boolean {
  if (!isUnknownOptionalProjectColumnError(error)) {
    return false;
  }

  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (!message.includes("thumb")) {
    return false;
  }

  if (Date.now() >= unsupportedUntil) {
    console.warn(
      "[projects] Appwrite table projects is missing optional thumb columns; " +
        `thumbs will not be persisted. Re-checking in ${Math.round(RECHECK_AFTER_MS / 60000)} min.`,
    );
  }

  unsupportedUntil = Date.now() + RECHECK_AFTER_MS;

  return true;
}

let lastSavedAtUnsupportedUntil = 0;

export function isProjectLastSavedAtColumnSupported(): boolean {
  return Date.now() >= lastSavedAtUnsupportedUntil;
}

export function markProjectLastSavedAtColumnUnsupported(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();

  if (!message.includes("lastsavedat") || !message.includes("unknown attribute")) {
    return false;
  }

  if (Date.now() >= lastSavedAtUnsupportedUntil) {
    console.warn(
      "[projects] Appwrite table projects is missing optional column lastSavedAt; " +
        `editor save timestamps will not be persisted. Re-checking in ${Math.round(RECHECK_AFTER_MS / 60000)} min.`,
    );
  }

  lastSavedAtUnsupportedUntil = Date.now() + RECHECK_AFTER_MS;

  return true;
}
