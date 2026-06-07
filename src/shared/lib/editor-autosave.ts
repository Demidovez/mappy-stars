const DEFAULT_PERSIST_DELAY_SECONDS = 2;

/**
 * Milliseconds without edits before autosave may enter the persist countdown (quiet period).
 */
export const EDITOR_AUTOSAVE_QUIET_MS = 500;

/**
 * Delay after the quiet period before the save request runs.
 * Set `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS` (seconds); invalid or missing → 2s.
 */
export function getEditorAutosavePersistDelayMs(): number {
  const raw = process.env.NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS;

  if (raw === undefined || String(raw).trim() === "") {
    return DEFAULT_PERSIST_DELAY_SECONDS * 1000;
  }

  const seconds = Number(raw);

  if (!Number.isFinite(seconds) || seconds < 0) {
    return DEFAULT_PERSIST_DELAY_SECONDS * 1000;
  }

  return Math.round(seconds * 1000);
}

/** @deprecated Use {@link getEditorAutosavePersistDelayMs} */
export function getEditorAutosaveDebounceMs(): number {
  return getEditorAutosavePersistDelayMs();
}
