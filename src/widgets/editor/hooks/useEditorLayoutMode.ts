"use client";

import { useSyncExternalStore } from "react";

export const EDITOR_DESKTOP_MIN_WIDTH_PX = 1280;

const DESKTOP_MEDIA_QUERY = `(min-width: ${EDITOR_DESKTOP_MIN_WIDTH_PX}px)`;

function subscribe(onStoreChange: () => void): () => void {
  const mediaQueryList = window.matchMedia(DESKTOP_MEDIA_QUERY);

  mediaQueryList.addEventListener("change", onStoreChange);

  return () => mediaQueryList.removeEventListener("change", onStoreChange);
}

function getSnapshot(): boolean {
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return true;
}

/** True when viewport is below the editor desktop breakpoint (xl / 1280px). */
export function useEditorLayoutMode(): { isDesktop: boolean; isMobile: boolean } {
  const isDesktop = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return { isDesktop, isMobile: !isDesktop };
}
