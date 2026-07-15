import { useContext } from "react";

import { InspectorColorPickerSessionContext } from "./InspectorColorPickerSessionProvider";

export function useInspectorColorPickerSession() {
  return useContext(InspectorColorPickerSessionContext);
}
