import { useContext } from "react";

import { type OverlayDismissRegistry, OverlayDismissRegistryContext } from "./overlay-dismiss-registry";

export function useOverlayDismissRegistry(): null | OverlayDismissRegistry {
  return useContext(OverlayDismissRegistryContext);
}
