"use client";

import { useEffect, useMemo, useState } from "react";

import { buildGoogleFontDocumentSpec } from "./css-font-family";
import { PREVIEW_FONT_SIZE_PX, PREVIEW_LOAD_TIMEOUT_MS, waitForGoogleFontPreview } from "./google-font-loader-helpers";

export function useGoogleFontPreviewReady(family: string): boolean {
  const trimmed = family.trim();

  const fontSpec = useMemo(
    () => (trimmed ? buildGoogleFontDocumentSpec(trimmed, PREVIEW_FONT_SIZE_PX) : null),
    [trimmed],
  );

  const cachedReady = fontSpec !== null && typeof document !== "undefined" && document.fonts.check(fontSpec);
  const [loadedFamily, setLoadedFamily] = useState<null | string>(null);
  const [failedFamily, setFailedFamily] = useState<null | string>(null);

  useEffect(() => {
    if (!fontSpec || document.fonts.check(fontSpec)) {
      return;
    }

    let cancelled = false;

    void waitForGoogleFontPreview(fontSpec, PREVIEW_LOAD_TIMEOUT_MS).then(
      () => {
        if (!cancelled) {
          setLoadedFamily(trimmed);
        }
      },
      () => {
        if (!cancelled) {
          setFailedFamily(trimmed);
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [fontSpec, trimmed]);

  return cachedReady || loadedFamily === trimmed || failedFamily === trimmed;
}
