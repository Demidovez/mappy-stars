import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { POPOVER_GAP_PX, POPOVER_WIDTH_PX, VIEWPORT_MARGIN_PX } from "../utils/color-input-utils";

import { useOverlayDismissRegistry } from "./useOverlayDismissRegistry";

interface PopoverRect {
  left: number;
  top: number;
  width: number;
}

interface UseColorPickerPopoverArgs {
  onPickerDismiss?: () => void;
  onPickerOpen?: () => void;
}

/**
 * Manages the floating color-picker popover: open state, viewport-aware
 * positioning relative to the anchor row, and dismissal on outside click,
 * Escape, or window resize. Host open/dismiss callbacks fire on transitions.
 */
export function useColorPickerPopover({ onPickerOpen, onPickerDismiss }: UseColorPickerPopoverArgs) {
  const overlayDismissRegistry = useOverlayDismissRegistry();
  const anchorRowRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const onPickerOpenRef = useRef(onPickerOpen);
  const onPickerDismissRef = useRef(onPickerDismiss);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [popoverRect, setPopoverRect] = useState<null | PopoverRect>(null);

  useLayoutEffect(() => {
    onPickerOpenRef.current = onPickerOpen;
  }, [onPickerOpen]);

  useLayoutEffect(() => {
    onPickerDismissRef.current = onPickerDismiss;
  }, [onPickerDismiss]);

  const dismiss = useCallback(() => {
    onPickerDismissRef.current?.();
    setPickerOpen(false);
  }, []);

  const layoutPopover = useCallback(() => {
    const row = anchorRowRef.current;

    if (!row) {
      return;
    }

    const r = row.getBoundingClientRect();
    const width = Math.min(POPOVER_WIDTH_PX, window.innerWidth - VIEWPORT_MARGIN_PX * 2);
    const centeredLeft = r.left + r.width / 2 - width / 2;
    const left = Math.min(Math.max(VIEWPORT_MARGIN_PX, centeredLeft), window.innerWidth - width - VIEWPORT_MARGIN_PX);

    setPopoverRect({
      top: r.bottom + POPOVER_GAP_PX,
      left,
      width,
    });
  }, []);

  const open = useCallback(() => {
    overlayDismissRegistry?.dismissAllDropdowns();
    onPickerOpenRef.current?.();
    layoutPopover();
    setPickerOpen(true);
  }, [layoutPopover, overlayDismissRegistry]);

  useEffect(() => {
    if (!overlayDismissRegistry) {
      return;
    }

    return overlayDismissRegistry.registerColorPickerDismiss(dismiss);
  }, [dismiss, overlayDismissRegistry]);

  useLayoutEffect(() => {
    if (pickerOpen) {
      layoutPopover();
    }
  }, [pickerOpen, layoutPopover]);

  useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    const onResize = () => {
      layoutPopover();
    };

    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("resize", onResize);
    };
  }, [pickerOpen, layoutPopover]);

  useEffect(() => {
    if (!pickerOpen) {
      return;
    }

    const onMouseDown = (event: MouseEvent) => {
      const node = event.target as Node;

      if (popoverRef.current?.contains(node)) {
        return;
      }

      if (anchorRowRef.current?.contains(node)) {
        return;
      }

      dismiss();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        dismiss();
      }
    };

    document.addEventListener("mousedown", onMouseDown, true);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("mousedown", onMouseDown, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [pickerOpen, dismiss]);

  return { anchorRowRef, dismiss, open, pickerOpen, popoverRect, popoverRef };
}
