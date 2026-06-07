import { createContext, useContext } from "react";

import { type ColorInputProps } from "@/shared/ui";

export type InspectorColorPickerSession = Pick<ColorInputProps, "onPickerDismiss" | "onPickerOpen">;

const InspectorColorPickerSessionContext = createContext<InspectorColorPickerSession>({});

export const InspectorColorPickerSessionProvider = InspectorColorPickerSessionContext.Provider;

export function useInspectorColorPickerSession() {
  return useContext(InspectorColorPickerSessionContext);
}
