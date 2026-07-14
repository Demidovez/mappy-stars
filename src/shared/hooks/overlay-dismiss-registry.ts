import { createContext, useContext } from "react";

export type OverlayDismissRegistry = {
  dismissAllColorPickers: () => void;
  dismissAllDropdowns: () => void;
  registerColorPickerDismiss: (dismiss: () => void) => () => void;
};

export const OverlayDismissRegistryContext = createContext<null | OverlayDismissRegistry>(null);

export function useOverlayDismissRegistry(): null | OverlayDismissRegistry {
  return useContext(OverlayDismissRegistryContext);
}
