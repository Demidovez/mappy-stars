"use client";

import { memo } from "react";

import { EditorDesktopLayoutView } from "./EditorDesktopLayoutView";

// Memoized so EditorShell re-renders driven by its own local state (dialogs,
// drag previews, export bookkeeping) don't recompute the whole editor tree when
// the shared layout props are unchanged.
export const EditorDesktopLayout = memo(EditorDesktopLayoutView);
