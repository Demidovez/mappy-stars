export const DEFAULT_TEXT_LINE_HEIGHT = 1.2;
export const DEFAULT_TEXT_LETTER_SPACING_PX = 0;
export const MIN_LINE_HEIGHT_PERCENT = 50;
export const MAX_LINE_HEIGHT_PERCENT = 500;
export const LINE_HEIGHT_PERCENT_STEP = 5;

export function resolveTextLineHeight(lineHeight: number | undefined): number {
  if (lineHeight !== undefined && Number.isFinite(lineHeight) && lineHeight > 0) {
    return lineHeight;
  }

  return DEFAULT_TEXT_LINE_HEIGHT;
}

export function resolveTextLetterSpacingPx(letterSpacing: number | undefined): number {
  if (letterSpacing !== undefined && Number.isFinite(letterSpacing)) {
    return letterSpacing;
  }

  return DEFAULT_TEXT_LETTER_SPACING_PX;
}

export function lineHeightPercentFromMultiplier(lineHeight: number | undefined): number {
  return Math.round(resolveTextLineHeight(lineHeight) * 100);
}

export function clampLineHeightPercent(percent: number): number {
  return Math.min(MAX_LINE_HEIGHT_PERCENT, Math.max(MIN_LINE_HEIGHT_PERCENT, percent));
}

export function lineHeightMultiplierFromPercent(percent: number): number {
  return clampLineHeightPercent(percent) / 100;
}

export function textLineHeightPx(fontSize: number, lineHeight: number | undefined): number {
  return fontSize * resolveTextLineHeight(lineHeight);
}

/** DOM keyboard event shape for {@link handleLineHeightPercentArrowKey}. */
export type LineHeightPercentArrowKeyEvent = Pick<
  KeyboardEvent,
  "altKey" | "ctrlKey" | "key" | "metaKey" | "preventDefault" | "shiftKey"
>;

export function handleLineHeightPercentArrowKey(
  event: LineHeightPercentArrowKeyEvent,
  options: {
    percentStep?: number;
    shiftPercentStepMultiplier?: number;
    applyPercent: (nextPercent: number) => void;
    readPercent: () => number;
  },
): boolean {
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") {
    return false;
  }

  if (event.altKey || event.metaKey || event.ctrlKey) {
    return false;
  }

  const base = options.percentStep ?? LINE_HEIGHT_PERCENT_STEP;
  const mult = event.shiftKey ? (options.shiftPercentStepMultiplier ?? 2) : 1;
  const step = base * mult;
  const delta = (event.key === "ArrowUp" ? 1 : -1) * step;

  event.preventDefault();

  const next = clampLineHeightPercent(options.readPercent() + delta);

  options.applyPercent(next);

  return true;
}
