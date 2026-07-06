"use client";

import { useEffect, useState } from "react";

import {
  ensureGoogleFontRenderReady,
  type GoogleFontRenderTarget,
  readSyncGoogleFontRenderTarget,
  type StableGoogleFontRender,
} from "./ensure-google-font-render-ready";

export type { StableGoogleFontRender } from "./ensure-google-font-render-ready";

function buildGoogleFontRenderTargetKey(family: string, fontWeight: number): string {
  return `${family}\0${fontWeight}`;
}

/** Keeps the previous family/weight on canvas until the requested render font is paint-ready. */
export function useStableGoogleFontRender(family: string, fontWeight?: number): StableGoogleFontRender {
  const trimmed = family.trim();
  const resolvedWeight = fontWeight ?? 400;
  const targetKey = buildGoogleFontRenderTargetKey(trimmed, resolvedWeight);

  const [settled, setSettled] = useState<GoogleFontRenderTarget | null>(() =>
    readSyncGoogleFontRenderTarget(trimmed, resolvedWeight),
  );

  const [hasSettledOnce, setHasSettledOnce] = useState(
    () => readSyncGoogleFontRenderTarget(trimmed, resolvedWeight) !== null,
  );

  useEffect(() => {
    if (!trimmed) {
      return;
    }

    let cancelled = false;

    const loadStableRenderFont = async () => {
      await ensureGoogleFontRenderReady(trimmed, resolvedWeight);

      if (!cancelled) {
        setHasSettledOnce(true);
        setSettled({ fontFamily: trimmed, fontWeight: resolvedWeight });
      }
    };

    void loadStableRenderFont();

    return () => {
      cancelled = true;
    };
  }, [resolvedWeight, targetKey, trimmed]);

  const settledKey = settled === null ? null : buildGoogleFontRenderTargetKey(settled.fontFamily, settled.fontWeight);
  const isSettling = settledKey !== targetKey;

  if (isSettling && settled !== null) {
    return { ...settled, hideUntilFirstSettle: false, isSettling: true };
  }

  if (settled !== null && !isSettling) {
    return { ...settled, hideUntilFirstSettle: false, isSettling: false };
  }

  return {
    fontFamily: trimmed,
    fontWeight: resolvedWeight,
    hideUntilFirstSettle: !hasSettledOnce,
    isSettling: true,
  };
}
