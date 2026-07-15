"use client";

import { useEffect, useMemo, useState } from "react";

import { buildGoogleFontDocumentSpec } from "./css-font-family";
import { ensureGoogleFontRenderReady } from "./ensure-google-font-render-ready";
import { buildGoogleFontRenderTargetKey, RENDER_FONT_SIZE_PX } from "./google-font-loader-helpers";

export function useGoogleFontRenderReady(family: null | string | undefined, fontWeight?: number): boolean {
  const trimmed = family?.trim() ?? "";
  const resolvedWeight = fontWeight ?? 400;

  const fontSpec = useMemo(
    () => (trimmed ? buildGoogleFontDocumentSpec(trimmed, RENDER_FONT_SIZE_PX, resolvedWeight) : null),
    [resolvedWeight, trimmed],
  );

  const readyKey = buildGoogleFontRenderTargetKey(trimmed, resolvedWeight);
  const cachedReady = fontSpec !== null && typeof document !== "undefined" && document.fonts.check(fontSpec);
  const [loadedKey, setLoadedKey] = useState<null | string>(null);

  useEffect(() => {
    if (!trimmed) {
      return;
    }

    let cancelled = false;

    const loadRenderFont = async () => {
      await ensureGoogleFontRenderReady(trimmed, resolvedWeight);

      if (!cancelled) {
        setLoadedKey(readyKey);
      }
    };

    void loadRenderFont();

    return () => {
      cancelled = true;
    };
  }, [fontSpec, readyKey, resolvedWeight, trimmed]);

  return cachedReady || loadedKey === readyKey;
}
