"use client";

import { PlusIcon } from "lucide-react";
import { useCallback } from "react";

import { type StarMapElement, type StarMapRingFrame } from "@/entities/project";
import { normalizeStarMapConfig } from "@/shared/api";
import { useLocale } from "@/shared/lib/i18n";
import { trackUmamiEvent } from "@/shared/lib/umami";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";

type StarMapRingsListSectionProps = {
  element: StarMapElement;
  onConfigChange: (elementId: string, patch: Record<string, unknown>) => void;
  onOpenRing: (frameId: string) => void;
};

type RingRowProps = {
  ring: StarMapRingFrame;
  onOpenRing: (frameId: string) => void;
};

const RingRow = ({ ring, onOpenRing }: RingRowProps) => {
  const handleClick = useCallback(() => {
    trackUmamiEvent("star_map_ring_open");
    onOpenRing(ring.id);
  }, [onOpenRing, ring.id]);

  return (
    <li key={ring.id}>
      <button
        className={cn(
          "flex w-full items-center gap-2 rounded-md border border-border/80 bg-muted/30 px-2 py-1.5 text-left text-sm transition-colors",
          "hover:bg-muted/60",
        )}
        onClick={handleClick}
        type="button"
      >
        <span
          aria-hidden
          className="size-3 shrink-0 rounded-full border border-border/60"
          style={{ backgroundColor: ring.color }}
        />
        <span className="min-w-0 flex-1 truncate">{ring.name}</span>
      </button>
    </li>
  );
};

export const StarMapRingsListSection = ({ element, onConfigChange, onOpenRing }: StarMapRingsListSectionProps) => {
  const { t } = useLocale();
  const c = normalizeStarMapConfig(element.config);

  const addRing = useCallback(() => {
    trackUmamiEvent("star_map_ring_add");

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
  }, [c.mapRingFrames, element.id, onConfigChange, onOpenRing, t]);

  return (
    <div className="-mx-4 flex flex-col gap-2 border-t border-border px-4 pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{t("starMapRingsSection")}</span>
        <Button
          aria-label={t("starMapRingAddAria")}
          className="size-8 shrink-0"
          onClick={addRing}
          size="icon"
          type="button"
          variant="outline"
        >
          <PlusIcon aria-hidden className="size-4" />
        </Button>
      </div>

      {c.mapRingFrames.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("starMapRingsEmpty")}</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {c.mapRingFrames.map((ring) => (
            <RingRow key={ring.id} onOpenRing={onOpenRing} ring={ring} />
          ))}
        </ul>
      )}
    </div>
  );
};
