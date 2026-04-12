const DEFAULT_DEBOUNCE_SECONDS = 2;

/**
 * Delay before persisting editor changes after the last edit.
 * Set `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS` (seconds); invalid or missing → 2s.
 */
export function getEditorAutosaveDebounceMs(): number {
  const raw = process.env.NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS;
  if (raw === undefined || String(raw).trim() === "") {
    return DEFAULT_DEBOUNCE_SECONDS * 1000;
  }
  const seconds = Number(raw);
  if (!Number.isFinite(seconds) || seconds < 0) {
    return DEFAULT_DEBOUNCE_SECONDS * 1000;
  }
  return Math.round(seconds * 1000);
}
