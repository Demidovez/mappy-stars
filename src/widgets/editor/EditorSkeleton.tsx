"use client";

import { useEditorLayoutMode } from "./hooks/useEditorLayoutMode";
import { EditorDesktopSkeleton } from "./skeleton/EditorDesktopSkeleton";
import { EditorMobileSkeleton } from "./skeleton/EditorMobileSkeleton";

export const EditorSkeleton = () => {
  const { isMobile } = useEditorLayoutMode();

  return (
    <div
      aria-busy="true"
      aria-label="Loading..."
      className="flex h-full min-h-0 flex-col overflow-hidden bg-background text-foreground transition-colors duration-200"
      role="status"
    >
      {isMobile ? <EditorMobileSkeleton /> : <EditorDesktopSkeleton />}
    </div>
  );
};
