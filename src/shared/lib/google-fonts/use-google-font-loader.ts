"use client";

import { useEffect, useMemo, useState } from "react";

import { type EditorProject } from "@/entities/project";

import { buildGoogleFontDocumentSpec } from "./css-font-family";
import { ensureGoogleFontRenderReady, GOOGLE_FONT_RENDER_SIZE_PX } from "./ensure-google-font-render-ready";
import { loadGoogleFontForRender, loadGoogleFontPreview, loadGoogleFontPreviewBatch } from "./load-google-font";
import { collectGoogleFontRenderRequests } from "./project-google-font-requests";
import { useStableGoogleFontRender } from "./use-stable-google-font-render";

export type { StableGoogleFontRender } from "./ensure-google-font-render-ready";
export { useStableGoogleFontRender } from "./use-stable-google-font-render";

const PREVIEW_FONT_SIZE_PX = 16;
const PREVIEW_LOAD_TIMEOUT_MS = 5_000;
const RENDER_FONT_SIZE_PX = GOOGLE_FONT_RENDER_SIZE_PX;

function buildGoogleFontRenderTargetKey(family: string, fontWeight: number): string {
  return `${family}\0${fontWeight}`;
}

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

/** @deprecated Use {@link useStableGoogleFontRender} when weight matters on canvas. */
export function useStableGoogleFontFamily(family: string, fontWeight?: number): string {
  return useStableGoogleFontRender(family, fontWeight).fontFamily;
}

export function useGoogleFontForRender(family: null | string | undefined, fontWeight?: number): void {
  useGoogleFontRenderReady(family, fontWeight);
}

export function useProjectGoogleFonts(project: EditorProject): void {
  const renderRequests = useMemo(() => collectGoogleFontRenderRequests(project), [project]);

  useEffect(() => {
    for (const { family, fontWeight } of renderRequests) {
      loadGoogleFontForRender(family, fontWeight);
    }
  }, [renderRequests]);
}
