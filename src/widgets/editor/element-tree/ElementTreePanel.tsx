"use client";

import { memo } from "react";

import { ElementTreePanelView } from "./ElementTreePanelView";

// Memoized: skips re-render when the layout re-renders but the layer list's inputs
// (elements, selection, handlers) are unchanged.
export const ElementTreePanel = memo(ElementTreePanelView);
