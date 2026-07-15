"use client";

import { memo } from "react";

import { InspectorPanelView } from "./InspectorPanelView";

// Memoized: skips re-render when the layout re-renders but this panel's inputs
// (project, selection, handlers) are unchanged.
export const InspectorPanel = memo(InspectorPanelView);
