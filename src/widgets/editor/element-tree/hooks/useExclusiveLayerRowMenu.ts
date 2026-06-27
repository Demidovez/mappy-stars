import { useCallback, useState } from "react";

export type LayerRowMenuKind = "context" | "dropdown";

type OpenLayerRowMenu = {
  elementId: string;
  kind: LayerRowMenuKind;
};

/** Ensures at most one layer-row context or actions dropdown menu is open at a time. */
export function useExclusiveLayerRowMenu() {
  const [openMenu, setOpenMenu] = useState<null | OpenLayerRowMenu>(null);

  const isMenuOpen = useCallback(
    (elementId: string, kind: LayerRowMenuKind) => openMenu?.elementId === elementId && openMenu.kind === kind,
    [openMenu],
  );

  const createOpenChangeHandler = useCallback(
    (elementId: string, kind: LayerRowMenuKind) => (open: boolean) => {
      if (open) {
        setOpenMenu({ elementId, kind });

        return;
      }

      setOpenMenu((current) => (current?.elementId === elementId && current.kind === kind ? null : current));
    },
    [],
  );

  return { createOpenChangeHandler, isMenuOpen };
}
