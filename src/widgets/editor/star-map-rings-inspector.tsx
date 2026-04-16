"use client";

import { ArrowLeftIcon, MoreVerticalIcon, PlusIcon } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import {
  type StarMapElement,
  type StarMapRingFrame,
  type StarMapRingLineStyle,
} from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import {
  cmInputNumberFromPx,
  handlePosterRoundedPxArrowKey,
  layoutPxFromCm,
  parseCmNumberInput,
} from "@/shared/lib/poster-dimension-cm";
import { cn } from "@/shared/lib/utils";
import {
  Button,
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
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui";

function Field({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

export function StarMapRingsListSection({
  element,
  onConfigChange,
  onOpenRing,
}: {
  element: StarMapElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onOpenRing: (frameId: string) => void;
}) {
  const { t } = useLocale();
  const c = normalizeStarMapConfig(element.config);

  const addRing = () => {
    const id = crypto.randomUUID();
    const nextName = `${t("starMapRingDefaultName")} ${c.mapRingFrames.length + 1}`;
    const nextFrames: StarMapRingFrame[] = [
      ...c.mapRingFrames,
      {
        id,
        name: nextName,
        color: "#cbd5e1",
        inset: 0,
        strokeWidth: 2,
        lineStyle: "solid",
      },
    ];
    onConfigChange(element.id, { mapRingFrames: nextFrames });
    onOpenRing(id);
  };

  return (
    <div className="-mx-4 flex flex-col gap-2 border-t border-border px-4 pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{t("starMapRingsSection")}</span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8 shrink-0"
          aria-label={t("starMapRingAddAria")}
          onClick={addRing}
        >
          <PlusIcon className="size-4" aria-hidden />
        </Button>
      </div>

      {c.mapRingFrames.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {t("starMapRingsEmpty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {c.mapRingFrames.map((ring) => (
            <li key={ring.id}>
              <button
                type="button"
                className={cn(
                  "flex w-full items-center gap-2 rounded-md border border-border/80 bg-muted/30 px-2 py-1.5 text-left text-sm transition-colors",
                  "hover:bg-muted/60",
                )}
                onClick={() => onOpenRing(ring.id)}
              >
                <span
                  className="size-3 shrink-0 rounded-full border border-border/60"
                  style={{ backgroundColor: ring.color }}
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">{ring.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StarMapRingDetailPanel({
  element,
  frame,
  onConfigChange,
  onBack,
}: {
  element: StarMapElement;
  frame: StarMapRingFrame;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onBack: () => void;
}) {
  const { t } = useLocale();
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameDraft, setRenameDraft] = useState(frame.name);

  const patchFrame = (patch: Partial<StarMapRingFrame>) => {
    const c = normalizeStarMapConfig(element.config);
    const next = c.mapRingFrames.map((f) =>
      f.id === frame.id ? { ...f, ...patch } : f,
    );
    onConfigChange(element.id, { mapRingFrames: next });
  };

  const duplicate = () => {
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
  };

  const remove = () => {
    const c = normalizeStarMapConfig(element.config);
    const next = c.mapRingFrames.filter((f) => f.id !== frame.id);
    onConfigChange(element.id, { mapRingFrames: next });
    onBack();
  };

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
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">
          {frame.name}
        </span>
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
            <DropdownMenuItem
              onSelect={() => {
                setRenameDraft(frame.name);
                setRenameOpen(true);
              }}
            >
              {t("starMapRingRename")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={duplicate}>
              {t("starMapRingDuplicate")}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={remove}>
              {t("starMapRingDelete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-y-contain px-4 py-2 pr-3 [scrollbar-gutter:stable]">
        <Field label={t("frameColor")}>
          <ColorInput
            value={frame.color}
            onChange={(next) => patchFrame({ color: next })}
          />
        </Field>

        <Field label={t("starMapRingInset")}>
          <ShadcnInput
            type="number"
            step={0.001}
            value={cmInputNumberFromPx(frame.inset)}
            onChange={(event) => {
              const cm = parseCmNumberInput(event.target.value);
              if (cm == null) {
                return;
              }

              patchFrame({
                inset: Math.max(0, layoutPxFromCm(cm)),
              });
            }}
            onKeyDown={(event) =>
              handlePosterRoundedPxArrowKey(event, {
                readPx: () => frame.inset,
                applyPx: (nextPx) => patchFrame({ inset: Math.max(0, nextPx) }),
                minPx: 0,
              })
            }
          />
        </Field>

        <Field label={t("starMapRingLineStyle")}>
          <Select
            value={frame.lineStyle}
            onValueChange={(v) =>
              patchFrame({ lineStyle: v as StarMapRingLineStyle })
            }
          >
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
        </Field>

        <Field label={t("starMapRingStrokeWidth")}>
          <ShadcnInput
            type="number"
            step={0.001}
            value={cmInputNumberFromPx(frame.strokeWidth)}
            onChange={(event) => {
              const cm = parseCmNumberInput(event.target.value);
              if (cm == null) {
                return;
              }

              const px = layoutPxFromCm(cm);
              patchFrame({
                strokeWidth: Math.min(512, Math.max(1, px)),
              });
            }}
            onKeyDown={(event) =>
              handlePosterRoundedPxArrowKey(event, {
                readPx: () => frame.strokeWidth,
                applyPx: (nextPx) =>
                  patchFrame({
                    strokeWidth: Math.min(512, Math.max(1, nextPx)),
                  }),
                minPx: 1,
                maxPx: 512,
              })
            }
          />
        </Field>
      </div>

      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("starMapRingRenameTitle")}</DialogTitle>
          </DialogHeader>
          <ShadcnInput
            value={renameDraft}
            placeholder={t("starMapRingNamePlaceholder")}
            onChange={(e) => setRenameDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const trimmed = renameDraft.trim();
                if (trimmed) {
                  patchFrame({ name: trimmed });
                }
                setRenameOpen(false);
              }
            }}
          />
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setRenameOpen(false)}
            >
              {t("closeNotification")}
            </Button>
            <Button
              type="button"
              onClick={() => {
                const trimmed = renameDraft.trim();
                if (trimmed) {
                  patchFrame({ name: trimmed });
                }
                setRenameOpen(false);
              }}
            >
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
