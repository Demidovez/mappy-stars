"use client";

import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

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

export function reduceInspectorDropdownOpenId(
  current: InspectorDropdownId | null,
  overlayId: InspectorDropdownId,
  nextOpen: boolean,
): InspectorDropdownId | null {
  if (nextOpen) {
    return overlayId;
  }

  return current === overlayId ? null : current;
}

type InspectorDropdownSessionContextValue = {
  openId: InspectorDropdownId | null;
  setOpenId: Dispatch<SetStateAction<InspectorDropdownId | null>>;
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
  const openId = context?.openId ?? null;

  const onOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!context) {
        return;
      }

      context.setOpenId((current) => reduceInspectorDropdownOpenId(current, overlayId, nextOpen));
    },
    [context, overlayId],
  );

  return { onOpenChange, open, openId };
}
