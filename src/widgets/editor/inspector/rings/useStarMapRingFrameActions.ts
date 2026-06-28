import { type ChangeEvent, type KeyboardEvent, useCallback, useState } from "react";

import { type StarMapElement, type StarMapRingFrame } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { trackUmamiEvent } from "@/shared/lib/umami";

type UseStarMapRingFrameActionsParams = {
  element: StarMapElement;
  frame: StarMapRingFrame;
  onBack: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  t: (key: string) => string;
};

export const useStarMapRingFrameActions = ({
  element,
  frame,
  onBack,
  onConfigChange,
  t,
}: UseStarMapRingFrameActionsParams) => {
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState(frame.name);

  const patchFrame = useCallback(
    (patch: Partial<StarMapRingFrame>) => {
      trackUmamiEvent("star_map_ring_edit");

      const config = normalizeStarMapConfig(element.config);

      const next = config.mapRingFrames.map((ringFrame) =>
        ringFrame.id === frame.id ? { ...ringFrame, ...patch } : ringFrame,
      );

      onConfigChange(element.id, { mapRingFrames: next });
    },
    [element, frame.id, onConfigChange],
  );

  const duplicate = useCallback(() => {
    trackUmamiEvent("star_map_ring_edit", { action: "duplicate" });

    const config = normalizeStarMapConfig(element.config);
    const id = crypto.randomUUID();

    const copy: StarMapRingFrame = {
      ...frame,
      id,
      name: `${frame.name} (${t("starMapRingCopySuffix")})`,
    };

    const index = config.mapRingFrames.findIndex((ringFrame) => ringFrame.id === frame.id);
    const next = [...config.mapRingFrames];

    next.splice(index + 1, 0, copy);
    onConfigChange(element.id, { mapRingFrames: next });
  }, [element, frame, onConfigChange, t]);

  const remove = useCallback(() => {
    trackUmamiEvent("star_map_ring_edit", { action: "delete" });

    const config = normalizeStarMapConfig(element.config);
    const next = config.mapRingFrames.filter((ringFrame) => ringFrame.id !== frame.id);

    onConfigChange(element.id, { mapRingFrames: next });
    onBack();
  }, [element, frame.id, onBack, onConfigChange]);

  const openRename = useCallback(() => {
    setRenameDraft(frame.name);
    setRenameOpen(true);
  }, [frame.name]);

  const handleRenameDraftChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setRenameDraft(event.target.value);
  }, []);

  const handleRenameKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        const trimmed = renameDraft.trim();

        if (trimmed) {
          patchFrame({ name: trimmed });
        }

        setRenameOpen(false);
      }
    },
    [patchFrame, renameDraft],
  );

  const closeRename = useCallback(() => {
    setRenameOpen(false);
  }, []);

  const saveRename = useCallback(() => {
    const trimmed = renameDraft.trim();

    if (trimmed) {
      patchFrame({ name: trimmed });
    }

    setRenameOpen(false);
  }, [patchFrame, renameDraft]);

  return {
    closeRename,
    duplicate,
    handleRenameDraftChange,
    handleRenameKeyDown,
    openRename,
    patchFrame,
    remove,
    renameDraft,
    renameOpen,
    saveRename,
    setRenameOpen,
  };
};
