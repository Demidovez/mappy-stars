"use client";

import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from "react";

export const INSPECTOR_DROPDOWN_IDS = {
  dividerType: "inspector-divider-type",
  dividerTypeMulti: "inspector-divider-type-multi",
  export: "inspector-export",
  imageObjectFit: "inspector-image-object-fit",
  imageObjectFitMulti: "inspector-image-object-fit-multi",
  imageObjectPosition: "inspector-image-object-position",
  posterBackgroundFit: "inspector-poster-background-fit",
  posterBackgroundPosition: "inspector-poster-background-position",
  posterSize: "inspector-poster-size",
} as const;

export type InspectorDropdownId = string;

type InspectorDropdownSessionContextValue = {
  openId: InspectorDropdownId | null;
  setOpenId: (id: InspectorDropdownId | null) => void;
};

const InspectorDropdownSessionContext = createContext<InspectorDropdownSessionContextValue | null>(null);

type InspectorDropdownSessionProviderProps = {
  children: ReactNode;
};

export const InspectorDropdownSessionProvider = ({ children }: InspectorDropdownSessionProviderProps) => {
  const [openId, setOpenId] = useState<InspectorDropdownId | null>(null);

  const value = useMemo(
    (): InspectorDropdownSessionContextValue => ({
      openId,
      setOpenId,
    }),
    [openId],
  );

  return <InspectorDropdownSessionContext.Provider value={value}>{children}</InspectorDropdownSessionContext.Provider>;
};

export function useInspectorDropdownSession(overlayId: InspectorDropdownId) {
  const context = useContext(InspectorDropdownSessionContext);
  const open = context?.openId === overlayId;

  const onOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!context) {
        return;
      }

      if (nextOpen) {
        context.setOpenId(overlayId);

        return;
      }

      if (context.openId === overlayId) {
        context.setOpenId(null);
      }
    },
    [context, overlayId],
  );

  return { onOpenChange, open };
}
