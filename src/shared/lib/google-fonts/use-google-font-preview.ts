"use client";

import { useEffect } from "react";

import { loadGoogleFontPreview } from "./load-google-font";

export function useGoogleFontPreview(family: null | string | undefined): void {
  useEffect(() => {
    if (!family) {
      return;
    }

    loadGoogleFontPreview(family);
  }, [family]);
}
