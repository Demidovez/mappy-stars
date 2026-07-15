"use client";

import { useContext, useEffect, useRef } from "react";

import { InspectorDropdownSessionContext } from "./InspectorDropdownSessionProvider";

/** Clears open inspector dropdowns when the selected layer changes or is cleared. */
export function useDismissInspectorDropdownsOnSelectionChange(selectedElementId: null | string) {
  const setOpenId = useContext(InspectorDropdownSessionContext)?.setOpenId;
  const previousElementIdRef = useRef(selectedElementId);

  useEffect(() => {
    if (previousElementIdRef.current === selectedElementId) {
      return;
    }

    previousElementIdRef.current = selectedElementId;
    setOpenId?.(null);
  }, [selectedElementId, setOpenId]);
}
