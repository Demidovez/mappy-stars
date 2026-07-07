import { createContext, useContext } from "react";

import { type ColorInputProps } from "@/shared/ui";

export type InspectorColorPickerSession = Pick<ColorInputProps, "onPickerDismiss" | "onPickerOpen"> & {
  onFontFamilyDismiss?: () => void;
  onFontFamilyOpen?: () => void;
};

const InspectorColorPickerSessionContext = createContext<InspectorColorPickerSession>({});

export const InspectorColorPickerSessionProvider = InspectorColorPickerSessionContext.Provider;

export function useInspectorColorPickerSession() {
  return useContext(InspectorColorPickerSessionContext);
}

export function useInspectorFontFamilySession() {
  const { onFontFamilyDismiss, onFontFamilyOpen } = useContext(InspectorColorPickerSessionContext);

  return { onFontFamilyDismiss, onFontFamilyOpen };
}
