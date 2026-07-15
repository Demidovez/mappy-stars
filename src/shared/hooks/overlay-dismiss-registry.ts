import { createContext } from "react";

export type OverlayDismissRegistry = {
  dismissAllColorPickers: () => void;
  dismissAllDropdowns: () => void;
  registerColorPickerDismiss: (dismiss: () => void) => () => void;
};

export const OverlayDismissRegistryContext = createContext<null | OverlayDismissRegistry>(null);
