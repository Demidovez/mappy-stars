"use client";

import { ArrowLeftIcon, MoreVerticalIcon } from "lucide-react";
import { useCallback, useState } from "react";

import { type StarMapElement, type StarMapRingFrame, type StarMapRingLineStyle } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
import { trackUmamiEvent } from "@/shared/lib/umami";
import {
  Button,
  CmBackedPosterPxInput,
  ColorInput,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Input as ShadcnInput,
} from "@/shared/ui";

import { InspectorSectionCard } from "../InspectorSectionCard";

import { RingField } from "./RingField";

type StarMapRingDetailPanelProps = {
  element: StarMapElement;
  frame: StarMapRingFrame;
  onBack: () => void;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
};

export const StarMapRingDetailPanel = ({ element, frame, onConfigChange, onBack }: StarMapRingDetailPanelProps) => {
  const { t } = useLocale();
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState(frame.name);

  const patchFrame = useCallback(
    (patch: Partial<StarMapRingFrame>) => {
      trackUmamiEvent("star_map_ring_edit");

      const c = normalizeStarMapConfig(element.config);
      const next = c.mapRingFrames.map((f) => (f.id === frame.id ? { ...f, ...patch } : f));

      onConfigChange(element.id, { mapRingFrames: next });
    },
    [element, frame.id, onConfigChange],
  );

  const duplicate = useCallback(() => {
    trackUmamiEvent("star_map_ring_edit", { action: "duplicate" });

    const c = normalizeStarMapConfig(element.config);
    const id = crypto.randomUUID();

    const copy: StarMapRingFrame = {
      ...frame,
      id,
      name: `${frame.name} (${t("starMapRingCopySuffix")})`,
    };

    const idx = c.mapRingFrames.findIndex((f) => f.id === frame.id);
    const next = [...c.mapRingFrames];

    next.splice(idx + 1, 0, copy);
    onConfigChange(element.id, { mapRingFrames: next });
  }, [element, frame, onConfigChange, t]);

  const remove = useCallback(() => {
    trackUmamiEvent("star_map_ring_edit", { action: "delete" });

    const c = normalizeStarMapConfig(element.config);
    const next = c.mapRingFrames.filter((f) => f.id !== frame.id);

    onConfigChange(element.id, { mapRingFrames: next });
    onBack();
  }, [element, frame.id, onBack, onConfigChange]);

  const handleOpenRename = useCallback(() => {
    setRenameDraft(frame.name);
    setRenameOpen(true);
  }, [frame.name]);

  const handleColorChange = useCallback(
    (next: string) => {
      patchFrame({ color: next });
    },
    [patchFrame],
  );

  const handleInsetPxChange = useCallback(
    (nextPx: number) => {
      patchFrame({ inset: Math.max(0, nextPx) });
    },
    [patchFrame],
  );

  const handleInsetKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => frame.inset,
        applyPx: (nextPx) => patchFrame({ inset: Math.max(0, nextPx) }),
        minPx: 0,
      });
    },
    [frame.inset, patchFrame],
  );

  const handleLineStyleChange = useCallback(
    (v: string) => {
      patchFrame({ lineStyle: v as StarMapRingLineStyle });
    },
    [patchFrame],
  );

  const handleStrokeWidthPxChange = useCallback(
    (nextPx: number) => {
      patchFrame({ strokeWidth: Math.min(512, Math.max(1, nextPx)) });
    },
    [patchFrame],
  );

  const handleStrokeWidthKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      handlePosterRoundedPxArrowKey(event, {
        readPx: () => frame.strokeWidth,
        applyPx: (nextPx) =>
          patchFrame({
            strokeWidth: Math.min(512, Math.max(1, nextPx)),
          }),
        minPx: 1,
        maxPx: 512,
      });
    },
    [frame.strokeWidth, patchFrame],
  );

  const handleRenameDraftChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setRenameDraft(e.target.value);
  }, []);

  const handleRenameKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        const trimmed = renameDraft.trim();

        if (trimmed) {
          patchFrame({ name: trimmed });
        }

        setRenameOpen(false);
      }
    },
    [patchFrame, renameDraft],
  );

  const handleCloseRename = useCallback(() => {
    setRenameOpen(false);
  }, []);

  const handleSaveRename = useCallback(() => {
    const trimmed = renameDraft.trim();

    if (trimmed) {
      patchFrame({ name: trimmed });
    }

    setRenameOpen(false);
  }, [patchFrame, renameDraft]);

  const lineOptions: Array<{ label: string; value: StarMapRingLineStyle }> = [
    { value: "solid", label: t("starMapRingLineSolid") },
    { value: "dashed", label: t("starMapRingLineDashed") },
    { value: "dotted", label: t("starMapRingLineDotted") },
  ];

  return (
    <>
      <InspectorSectionCard contentClassName="gap-0">
        <div className="flex items-center gap-2">
          <Button
            aria-label={t("starMapRingBack")}
            className="size-8 shrink-0"
            onClick={onBack}
            size="icon"
            type="button"
            variant="ghost"
          >
            <ArrowLeftIcon aria-hidden className="size-4" />
          </Button>
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{frame.name}</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                aria-label={t("starMapRingDetailMenuAria")}
                className="size-8 shrink-0"
                size="icon"
                type="button"
                variant="ghost"
              >
                <MoreVerticalIcon aria-hidden className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={handleOpenRename}>{t("starMapRingRename")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={duplicate}>{t("starMapRingDuplicate")}</DropdownMenuItem>
              <DropdownMenuItem onSelect={remove} variant="destructive">
                {t("starMapRingDelete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </InspectorSectionCard>

      <InspectorSectionCard title={t("inspectorSectionRingSettings")}>
        <RingField label={t("frameColor")}>
          <ColorInput onChange={handleColorChange} value={frame.color} />
        </RingField>

        <RingField label={t("starMapRingInset")}>
          <CmBackedPosterPxInput onKeyDown={handleInsetKeyDown} onPxChange={handleInsetPxChange} px={frame.inset} />
        </RingField>

        <RingField label={t("starMapRingLineStyle")}>
          <Select onValueChange={handleLineStyleChange} value={frame.lineStyle}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {lineOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </RingField>

        <RingField label={t("starMapRingStrokeWidth")}>
          <CmBackedPosterPxInput
            onKeyDown={handleStrokeWidthKeyDown}
            onPxChange={handleStrokeWidthPxChange}
            px={frame.strokeWidth}
          />
        </RingField>
      </InspectorSectionCard>

      <Dialog onOpenChange={setRenameOpen} open={renameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("starMapRingRenameTitle")}</DialogTitle>
          </DialogHeader>
          <ShadcnInput
            onChange={handleRenameDraftChange}
            onKeyDown={handleRenameKeyDown}
            placeholder={t("starMapRingNamePlaceholder")}
            value={renameDraft}
          />
          <DialogFooter>
            <Button onClick={handleCloseRename} type="button" variant="outline">
              {t("closeNotification")}
            </Button>
            <Button onClick={handleSaveRename} type="button">
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
