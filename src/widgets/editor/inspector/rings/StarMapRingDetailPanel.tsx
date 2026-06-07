"use client";

import { ArrowLeftIcon, MoreVerticalIcon } from "lucide-react";
import { useCallback, useState } from "react";

import { type StarMapElement, type StarMapRingFrame, type StarMapRingLineStyle } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { handlePosterRoundedPxArrowKey } from "@/shared/lib/poster-dimension-cm";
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
  Input as ShadcnInput,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

import { RingField } from "./RingField";

type StarMapRingDetailPanelProps = {
  element: StarMapElement;
  frame: StarMapRingFrame;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onBack: () => void;
};

export function StarMapRingDetailPanel({ element, frame, onConfigChange, onBack }: StarMapRingDetailPanelProps) {
  const { t } = useLocale();
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState(frame.name);

  const patchFrame = useCallback(
    (patch: Partial<StarMapRingFrame>) => {
      const c = normalizeStarMapConfig(element.config);
      const next = c.mapRingFrames.map((f) => (f.id === frame.id ? { ...f, ...patch } : f));

      onConfigChange(element.id, { mapRingFrames: next });
    },
    [element, frame.id, onConfigChange],
  );

  const duplicate = useCallback(() => {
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

  const lineOptions: Array<{ value: StarMapRingLineStyle; label: string }> = [
    { value: "solid", label: t("starMapRingLineSolid") },
    { value: "dashed", label: t("starMapRingLineDashed") },
    { value: "dotted", label: t("starMapRingLineDotted") },
  ];

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4">
      <div className="flex shrink-0 items-center gap-2 px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          aria-label={t("starMapRingBack")}
          onClick={onBack}
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{frame.name}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-8 shrink-0"
              aria-label={t("starMapRingDetailMenuAria")}
            >
              <MoreVerticalIcon className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={handleOpenRename}>{t("starMapRingRename")}</DropdownMenuItem>
            <DropdownMenuItem onSelect={duplicate}>{t("starMapRingDuplicate")}</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={remove}>
              {t("starMapRingDelete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-y-contain px-4 py-2 pr-3 [scrollbar-gutter:stable]">
        <RingField label={t("frameColor")}>
          <ColorInput value={frame.color} onChange={handleColorChange} />
        </RingField>

        <RingField label={t("starMapRingInset")}>
          <CmBackedPosterPxInput px={frame.inset} onPxChange={handleInsetPxChange} onKeyDown={handleInsetKeyDown} />
        </RingField>

        <RingField label={t("starMapRingLineStyle")}>
          <Select value={frame.lineStyle} onValueChange={handleLineStyleChange}>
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
            px={frame.strokeWidth}
            onPxChange={handleStrokeWidthPxChange}
            onKeyDown={handleStrokeWidthKeyDown}
          />
        </RingField>
      </div>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("starMapRingRenameTitle")}</DialogTitle>
          </DialogHeader>
          <ShadcnInput
            value={renameDraft}
            placeholder={t("starMapRingNamePlaceholder")}
            onChange={handleRenameDraftChange}
            onKeyDown={handleRenameKeyDown}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCloseRename}>
              {t("closeNotification")}
            </Button>
            <Button type="button" onClick={handleSaveRename}>
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
