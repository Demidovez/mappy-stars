"use client";

import { useEffect } from "react";

import { loadGoogleFontForRender, loadGoogleFontPreview } from "./load-google-font";

export function useGoogleFontPreview(family: null | string | undefined): void {
  useEffect(() => {
    if (!family) {
      return;
    }

    loadGoogleFontPreview(family);
  }, [family]);
}

export function useGoogleFontForRender(family: null | string | undefined, fontWeight?: number): void {
  useEffect(() => {
    if (!family) {
      return;
    }

    loadGoogleFontForRender(family, fontWeight);
  }, [family, fontWeight]);
}
