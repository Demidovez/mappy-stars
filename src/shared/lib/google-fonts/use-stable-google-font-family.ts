"use client";

import { useStableGoogleFontRender } from "./use-stable-google-font-render";

/** @deprecated Use {@link useStableGoogleFontRender} when weight matters on canvas. */
export function useStableGoogleFontFamily(family: string, fontWeight?: number): string {
  return useStableGoogleFontRender(family, fontWeight).fontFamily;
}
