import { GOOGLE_FONT_RENDER_SIZE_PX } from "./ensure-google-font-render-ready";

export const PREVIEW_FONT_SIZE_PX = 16;
export const PREVIEW_LOAD_TIMEOUT_MS = 5_000;
export const RENDER_FONT_SIZE_PX = GOOGLE_FONT_RENDER_SIZE_PX;

export function buildGoogleFontRenderTargetKey(family: string, fontWeight: number): string {
  return `${family}\0${fontWeight}`;
}

export function waitForGoogleFontPreview(fontSpec: string, timeoutMs: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => {
      reject(new Error("Font preview load timed out"));
    }, timeoutMs);

    void document.fonts.load(fontSpec).then(
      () => {
        window.clearTimeout(timeoutId);
        resolve();
      },
      (error: unknown) => {
        window.clearTimeout(timeoutId);
        reject(error instanceof Error ? error : new Error("Font preview load failed"));
      },
    );
  });
}
