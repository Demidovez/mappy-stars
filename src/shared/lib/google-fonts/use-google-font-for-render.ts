"use client";

import { useGoogleFontRenderReady } from "./use-google-font-render-ready";

export function useGoogleFontForRender(family: null | string | undefined, fontWeight?: number): void {
  useGoogleFontRenderReady(family, fontWeight);
}
