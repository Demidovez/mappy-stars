"use client";

import { useLayoutEffect } from "react";

import { formatSiteDocumentTitle } from "@/shared/lib/site-document-title";

export function useDocumentTitle(pageTitle: string): void {
  useLayoutEffect(() => {
    const trimmed = pageTitle.trim();

    if (!trimmed) {
      return;
    }

    const title = formatSiteDocumentTitle(trimmed);

    const apply = () => {
      if (document.title !== title) {
        document.title = title;
      }
    };

    apply();

    const observer = new MutationObserver(apply);

    observer.observe(document.head, {
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
    };
  }, [pageTitle]);
}
