"use client";

import { Loader2Icon, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { listUserImages } from "@/shared/api";
import { Button } from "@/shared/ui";

import {
  middleEllipsisFileName,
  userImageDisplayFileLabelFromSummary,
  userImageFileNameWithExt,
} from "../utils/user-image-file-name";

type UserImageInspectorNameBarProps = {
  imageId: string;
  canFetch: boolean;
  onRemove: () => void;
  loadingLabelKey: string;
  removeAriaKey: string;
  fallbackNameKey: string;
  t: (key: string) => string;
};

export function UserImageInspectorNameBar({
  imageId,
  canFetch,
  onRemove,
  loadingLabelKey,
  removeAriaKey,
  fallbackNameKey,
  t,
}: UserImageInspectorNameBarProps) {
  const trimmedId = imageId.trim();
  const fallbackBase = t(fallbackNameKey);
  const [fileLabel, setFileLabel] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const [charBudget, setCharBudget] = useState(36);

  useLayoutEffect(() => {
    const node = rowRef.current;

    if (!node || typeof ResizeObserver === "undefined") {
      return;
    }

    const measure = () => {
      const width = node.getBoundingClientRect().width;
      const reservedPx = 40;
      const textPx = Math.max(0, width - reservedPx);

      setCharBudget(Math.max(12, Math.floor(textPx / 7)));
    };

    measure();

    const ro = new ResizeObserver(measure);

    ro.observe(node);

    return () => {
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!trimmedId) {
      setFileLabel(null);
      setLoading(false);

      return;
    }

    if (!canFetch) {
      setFileLabel(userImageFileNameWithExt(undefined, undefined, fallbackBase));
      setLoading(false);

      return;
    }

    let cancelled = false;

    setLoading(true);

    const loadFileLabel = async () => {
      try {
        const list = await listUserImages();

        if (cancelled) {
          return;
        }

        const found = list.find((item) => item.id === trimmedId);

        setFileLabel(userImageDisplayFileLabelFromSummary(found, fallbackBase));
      } catch {
        if (!cancelled) {
          setFileLabel(userImageFileNameWithExt(undefined, undefined, fallbackBase));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadFileLabel();

    return () => {
      cancelled = true;
    };
  }, [canFetch, fallbackBase, trimmedId]);

  const fullLabel = fileLabel ?? userImageFileNameWithExt(undefined, undefined, fallbackBase);
  const displayLabel = loading || fileLabel == null ? null : middleEllipsisFileName(fullLabel, charBudget);

  return (
    <div ref={rowRef} className="flex min-h-9 min-w-0 flex-1 items-center gap-1">
      <span
        className="min-w-0 flex-1 truncate whitespace-nowrap text-sm leading-tight text-foreground"
        title={fullLabel}
      >
        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Loader2Icon className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
            <span className="sr-only">{t(loadingLabelKey)}</span>
          </span>
        ) : (
          (displayLabel ?? fullLabel)
        )}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={t(removeAriaKey)}
        onClick={onRemove}
      >
        <Trash2 className="size-4" aria-hidden />
      </Button>
    </div>
  );
}
