"use client";

import { useEffect, useMemo } from "react";

import { loadGoogleFontPreviewBatch } from "./load-google-font";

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
