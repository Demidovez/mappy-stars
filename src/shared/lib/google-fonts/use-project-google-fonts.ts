"use client";

import { useEffect, useMemo } from "react";

import { type EditorProject } from "@/entities/project";

import { loadGoogleFontForRender } from "./load-google-font";
import { collectGoogleFontRenderRequests } from "./project-google-font-requests";

export function useProjectGoogleFonts(project: EditorProject): void {
  const renderRequests = useMemo(() => collectGoogleFontRenderRequests(project), [project]);

  useEffect(() => {
    for (const { family, fontWeight } of renderRequests) {
      loadGoogleFontForRender(family, fontWeight);
    }
  }, [renderRequests]);
}
