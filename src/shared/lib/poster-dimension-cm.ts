import { POSTER_PX_PER_CM } from "./poster-print";

/** Poster layout space uses the same px-per-cm scale as print presets (300 DPI). */

export function posterPxToCm(px: number): number {
  if (!Number.isFinite(px)) {
    return 0;
  }

  return px / POSTER_PX_PER_CM;
}

export function posterCmToPx(cm: number): number {
  if (!Number.isFinite(cm)) {
    return 0;
  }

  return cm * POSTER_PX_PER_CM;
}

export function layoutPxFromCm(cm: number): number {
  return Math.round(posterCmToPx(cm));
}

export function fontSizePxFromCm(cm: number): number {
  return Math.max(1, Math.round(posterCmToPx(cm)));
}

/**
 * Value for `<input type="number">` fields showing poster-space lengths in cm.
 * Layout lengths are stored as integer px (`layoutPxFromCm` rounds); two
 * decimal places match that quantization so round-trips like 20 → px → 20
 * do not show as 19.998.
 */
export function cmInputNumberFromPx(px: number): number {
  return Number(posterPxToCm(px).toFixed(2));
}

export function parseCmNumberInput(raw: string): null | number {
  const n = Number.parseFloat(raw.replace(",", ".").trim());

  return Number.isFinite(n) ? n : null;
}

/** DOM keyboard event shape for {@link handlePosterRoundedPxArrowKey}. */
export type PosterPxArrowKeyEvent = Pick<
  KeyboardEvent,
  "altKey" | "ctrlKey" | "key" | "metaKey" | "preventDefault" | "shiftKey"
>;

/**
 * ArrowUp/ArrowDown for cm-backed `<input type="number">` fields whose stored
 * value is integer poster px (`layoutPxFromCm` / `fontSizePxFromCm`). Native
 * spin uses `step` in cm; when step is finer than one px expressed in cm,
 * `onChange` rounds back to the same px so the value looks stuck.
 */
export function handlePosterRoundedPxArrowKey(
  event: PosterPxArrowKeyEvent,
  options: {
    maxPx?: number;
    minPx?: number;
    /** Arrow step in px when Shift is not held (default 1). */
    pxStep?: number;
    /** Multiplier for Shift+Arrow (default 10). */
    shiftPxStepMultiplier?: number;
    applyPx: (nextPx: number) => void;
    readPx: () => number;
  },
): boolean {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
    return false;
  }

  if (event.altKey || event.metaKey || event.ctrlKey) {
    return false;
  }

  const base = options.pxStep ?? 1;
  const mult = event.shiftKey ? (options.shiftPxStepMultiplier ?? 10) : 1;
  const step = base * mult;
  const delta = (event.key === "ArrowUp" ? 1 : -1) * step;

  event.preventDefault();

  let next = options.readPx() + delta;

  if (options.minPx !== undefined) {
    next = Math.max(options.minPx, next);
  }

  if (options.maxPx !== undefined) {
    next = Math.min(options.maxPx, next);
  }

  options.applyPx(next);

  return true;
}

/** Offset of element box center from poster center (poster px). Positive X = right of center. */
export function elementCenterOffsetXFromPoster(
  elementLeftPx: number,
  elementWidthPx: number,
  posterWidthPx: number,
): number {
  return elementLeftPx + elementWidthPx / 2 - posterWidthPx / 2;
}

/** Offset of element box center from poster center (poster px). Positive Y = below center. */
export function elementCenterOffsetYFromPoster(
  elementTopPx: number,
  elementHeightPx: number,
  posterHeightPx: number,
): number {
  return elementTopPx + elementHeightPx / 2 - posterHeightPx / 2;
}

export function elementLeftFromCenterOffsetX(
  centerOffsetPx: number,
  elementWidthPx: number,
  posterWidthPx: number,
): number {
  return centerOffsetPx + posterWidthPx / 2 - elementWidthPx / 2;
}

export function elementTopFromCenterOffsetY(
  centerOffsetPx: number,
  elementHeightPx: number,
  posterHeightPx: number,
): number {
  return centerOffsetPx + posterHeightPx / 2 - elementHeightPx / 2;
}
