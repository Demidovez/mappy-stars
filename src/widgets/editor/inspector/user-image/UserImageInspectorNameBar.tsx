"use client";

import { Loader2Icon, Trash2 } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { listUserImages } from "@/shared/api";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";

import {
  middleEllipsisFileName,
  userImageDisplayFileLabelFromSummary,
  userImageFileNameWithExt,
} from "../utils/user-image-file-name";

import { USER_IMAGE_INSPECTOR_ICON_BUTTON_CLASS } from "./user-image-inspector-styles";

type UserImageInspectorNameBarProps = {
  canFetch: boolean;
  fallbackNameKey: string;
  imageId: string;
  loadingLabelKey: string;
  removeAriaKey: string;
  onRemove: () => void;
  t: (key: string) => string;
};

export const UserImageInspectorNameBar = ({
  imageId,
  canFetch,
  onRemove,
  loadingLabelKey,
  removeAriaKey,
  fallbackNameKey,
  t,
}: UserImageInspectorNameBarProps) => {
  const trimmedId = imageId.trim();
  const fallbackBase = t(fallbackNameKey);
  const staticLabel = userImageFileNameWithExt(undefined, undefined, fallbackBase);
  const [fileLabel, setFileLabel] = useState<null | string>(null);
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
    if (!trimmedId || !canFetch) {
      return;
    }

    let cancelled = false;

    const loadFileLabel = async () => {
      queueMicrotask(() => {
        if (!cancelled) {
          setFileLabel(null);
          setLoading(true);
        }
      });

      try {
        const list = await listUserImages();

        if (cancelled) {
          return;
        }

        const found = list.find((item) => item.id === trimmedId);

        setFileLabel(userImageDisplayFileLabelFromSummary(found, fallbackBase));
      } catch {
        if (!cancelled) {
          setFileLabel(staticLabel);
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
  }, [canFetch, fallbackBase, staticLabel, trimmedId]);

  const fullLabel = !trimmedId || !canFetch ? staticLabel : (fileLabel ?? staticLabel);
  const isLoading = Boolean(trimmedId && canFetch && loading);
  const awaitsFetchedLabel = Boolean(trimmedId && canFetch && fileLabel === null);
  const displayLabel = isLoading || awaitsFetchedLabel ? null : middleEllipsisFileName(fullLabel, charBudget);

  return (
    <div className="flex min-h-9 min-w-0 flex-1 items-center gap-1" ref={rowRef}>
      <span
        className="min-w-0 flex-1 truncate whitespace-nowrap text-sm leading-tight text-foreground"
        title={fullLabel}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Loader2Icon aria-hidden className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none" />
            <span className="sr-only">{t(loadingLabelKey)}</span>
          </span>
        ) : (
          (displayLabel ?? fullLabel)
        )}
      </span>
      <Button
        aria-label={t(removeAriaKey)}
        className={cn(
          USER_IMAGE_INSPECTOR_ICON_BUTTON_CLASS,
          "size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive",
        )}
        onClick={onRemove}
        size="icon"
        type="button"
        variant="ghost"
      >
        <Trash2 aria-hidden className="size-4" />
      </Button>
    </div>
  );
};
