import { createContext } from "react";

import { type ColorInputProps } from "@/shared/ui";

export type InspectorColorPickerSession = Pick<ColorInputProps, "onPickerDismiss" | "onPickerOpen"> & {
  onFontFamilyDismiss?: () => void;
  onFontFamilyOpen?: () => void;
};

export const InspectorColorPickerSessionContext = createContext<InspectorColorPickerSession>({});

export const InspectorColorPickerSessionProvider = InspectorColorPickerSessionContext.Provider;
