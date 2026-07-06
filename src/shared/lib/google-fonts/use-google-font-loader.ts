"use client";

import { useEffect, useMemo, useState } from "react";

import { cssFontFamilyValue } from "./css-font-family";
import { loadGoogleFontForRender, loadGoogleFontPreview, loadGoogleFontPreviewBatch } from "./load-google-font";

const PREVIEW_FONT_SIZE_PX = 16;
const PREVIEW_LOAD_TIMEOUT_MS = 5_000;

function waitForGoogleFontPreview(fontSpec: string, timeoutMs: number): Promise<void> {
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

export function useGoogleFontPreview(family: null | string | undefined): void {
  useEffect(() => {
    if (!family) {
      return;
    }

    loadGoogleFontPreview(family);
  }, [family]);
}

export function useGoogleFontPreviewBatch(families: readonly string[]): void {
  const batchKey = useMemo(
    () =>
      families
        .map((family) => family.trim())
        .filter(Boolean)
        .join("\0"),
    [families],
  );

  useEffect(() => {
    if (!batchKey) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      loadGoogleFontPreviewBatch(batchKey.split("\0"));
    }, 100);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [batchKey]);
}

export function useGoogleFontPreviewReady(family: string): boolean {
  const trimmed = family.trim();

  const fontSpec = useMemo(
    () => (trimmed ? `${PREVIEW_FONT_SIZE_PX}px ${cssFontFamilyValue(trimmed)}` : null),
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

export function useGoogleFontForRender(family: null | string | undefined, fontWeight?: number): void {
  useEffect(() => {
    if (!family) {
      return;
    }

    loadGoogleFontForRender(family, fontWeight);
  }, [family, fontWeight]);
}
