"use client";

import {
  createContext,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { type OverlayDismissRegistry, OverlayDismissRegistryContext } from "@/shared/hooks/overlay-dismiss-registry";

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
  starMapDate: "inspector-star-map-date",
  starMapTime: "inspector-star-map-time",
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
  dismissAllColorPickers: () => void;
  dismissAllDropdowns: () => void;
  registerColorPickerDismiss: (dismiss: () => void) => () => void;
};

const InspectorDropdownSessionContext = createContext<InspectorDropdownSessionContextValue | null>(null);

type InspectorDropdownSessionProviderProps = {
  children: ReactNode;
};

export const InspectorDropdownSessionProvider = ({ children }: InspectorDropdownSessionProviderProps) => {
  const [openId, setOpenId] = useState<InspectorDropdownId | null>(null);
  const colorPickerDismissRef = useRef(new Set<() => void>());

  const registerColorPickerDismiss = useCallback((dismiss: () => void) => {
    colorPickerDismissRef.current.add(dismiss);

    return () => {
      colorPickerDismissRef.current.delete(dismiss);
    };
  }, []);

  const dismissAllColorPickers = useCallback(() => {
    for (const dismiss of colorPickerDismissRef.current) {
      dismiss();
    }
  }, []);

  const dismissAllDropdowns = useCallback(() => {
    setOpenId(null);
  }, []);

  const dropdownSessionValue = useMemo(
    (): InspectorDropdownSessionContextValue => ({
      dismissAllColorPickers,
      dismissAllDropdowns,
      openId,
      registerColorPickerDismiss,
      setOpenId,
    }),
    [dismissAllColorPickers, dismissAllDropdowns, openId, registerColorPickerDismiss],
  );

  const overlayDismissRegistry = useMemo(
    (): OverlayDismissRegistry => ({
      dismissAllColorPickers,
      dismissAllDropdowns,
      registerColorPickerDismiss,
    }),
    [dismissAllColorPickers, dismissAllDropdowns, registerColorPickerDismiss],
  );

  return (
    <InspectorDropdownSessionContext.Provider value={dropdownSessionValue}>
      <OverlayDismissRegistryContext.Provider value={overlayDismissRegistry}>
        {children}
      </OverlayDismissRegistryContext.Provider>
    </InspectorDropdownSessionContext.Provider>
  );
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

      if (nextOpen) {
        context.dismissAllColorPickers();
      }

      context.setOpenId((current) => reduceInspectorDropdownOpenId(current, overlayId, nextOpen));
    },
    [context, overlayId],
  );

  return { onOpenChange, open, openId };
}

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
