"use client";

import { memo } from "react";

import { EditorMobileLayoutView } from "./EditorMobileLayoutView";

// Memoized so EditorShell's local-state re-renders don't recompute the layout
// tree when the shared layout props are unchanged.
export const EditorMobileLayout = memo(EditorMobileLayoutView);
