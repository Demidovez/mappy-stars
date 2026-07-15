"use client";

import { useCallback, useContext } from "react";

import {
  type InspectorDropdownId,
  InspectorDropdownSessionContext,
  reduceInspectorDropdownOpenId,
} from "./InspectorDropdownSessionProvider";

export function useInspectorDropdownSession(overlayId: InspectorDropdownId) {
  const context = useContext(InspectorDropdownSessionContext);
  const open = context?.openId === overlayId;
  const openId = context?.openId ?? null;

  const onOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!context) {
        return;
      }

      if (nextOpen) {
        context.dismissAllColorPickers();
      }

      context.setOpenId((current) => reduceInspectorDropdownOpenId(current, overlayId, nextOpen));
    },
    [context, overlayId],
  );

  return { onOpenChange, open, openId };
}
