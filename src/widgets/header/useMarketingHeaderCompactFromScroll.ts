"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

import {
  getInitialMarketingHeaderCompact,
  MARKETING_HEADER_TRANSITION_MS,
  resolveMarketingHeaderCompactFromScroll,
  writeMarketingHeaderCompactToDocument,
} from "./marketing-layout";

type MarketingHeaderCompactStore = {
  compact: boolean;
};

export function useMarketingHeaderCompactFromScroll(enabled: boolean): boolean {
  const storeRef = useRef<MarketingHeaderCompactStore>({ compact: false });

  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (!enabled) {
        return () => {};
      }

      const store = storeRef.current;
      const initialCompact = getInitialMarketingHeaderCompact();

      store.compact = initialCompact;
      writeMarketingHeaderCompactToDocument(initialCompact);

      let transitionLocked = false;
      let lockTimeout: null | ReturnType<typeof setTimeout> = null;

      const lockCompactTransition = () => {
        transitionLocked = true;

        if (lockTimeout) {
          clearTimeout(lockTimeout);
        }

        lockTimeout = setTimeout(() => {
          transitionLocked = false;
        }, MARKETING_HEADER_TRANSITION_MS);
      };

      const onScroll = () => {
        if (transitionLocked) {
          return;
        }

        const next = resolveMarketingHeaderCompactFromScroll(window.scrollY, store.compact);

        if (next === store.compact) {
          return;
        }

        store.compact = next;
        writeMarketingHeaderCompactToDocument(next);
        lockCompactTransition();
        onStoreChange();
      };

      window.addEventListener("scroll", onScroll, { passive: true });

      if (initialCompact) {
        onStoreChange();
      }

      return () => {
        window.removeEventListener("scroll", onScroll);

        if (lockTimeout) {
          clearTimeout(lockTimeout);
        }
      };
    },
    [enabled],
  );

  const getSnapshot = useCallback(() => (enabled ? storeRef.current.compact : false), [enabled]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
