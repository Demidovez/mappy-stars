import { useContext } from "react";

import { InspectorColorPickerSessionContext } from "./InspectorColorPickerSessionProvider";

export function useInspectorFontFamilySession() {
  const { onFontFamilyDismiss, onFontFamilyOpen } = useContext(InspectorColorPickerSessionContext);

  return { onFontFamilyDismiss, onFontFamilyOpen };
}
