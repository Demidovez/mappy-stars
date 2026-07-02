"use client";

import { useCallback, useEffect, useState } from "react";

import {
  type DividerBuiltinShapeId,
  dividerBuiltinShapePublicPath,
  findDividerBuiltinShape,
} from "@/shared/lib/divider-shapes/catalog";
import { scaleTintedDividerShapeSvg, tintDividerShapeSvg } from "@/shared/lib/divider-shapes/tint-shape-svg";
import { cn } from "@/shared/lib/utils";

type DividerBuiltinShapeThumbProps = {
  builtinId: DividerBuiltinShapeId;
  color: string;
  fileName: string;
  isSelected: boolean;
  label: string;
  opacity: number;
  onSelect: (builtinId: DividerBuiltinShapeId) => void;
};

export const DividerBuiltinShapeThumb = ({
  builtinId,
  color,
  fileName,
  isSelected,
  label,
  onSelect,
  opacity,
}: DividerBuiltinShapeThumbProps) => {
  const [previewMarkup, setPreviewMarkup] = useState<null | string>(null);
  const thumbAspectRatio = findDividerBuiltinShape(builtinId)?.aspectRatio ?? 2;

  const handleSelect = useCallback(() => {
    onSelect(builtinId);
  }, [builtinId, onSelect]);

  useEffect(() => {
    let cancelled = false;

    void fetch(dividerBuiltinShapePublicPath(fileName))
      .then((response) => response.text())
      .then((svg) => {
        if (cancelled) {
          return;
        }

        const tinted = tintDividerShapeSvg(svg, color, opacity);

        setPreviewMarkup(scaleTintedDividerShapeSvg(tinted, 1, 1, 0, 0, { useRelativeSize: true }));
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewMarkup(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [color, fileName, opacity]);

  return (
    <button
      aria-label={label}
      aria-pressed={isSelected}
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-xl border bg-muted/20 transition-colors",
        isSelected ? "border-primary ring-2 ring-primary/20" : "border-border hover:border-primary/40",
      )}
      onClick={handleSelect}
      style={{ aspectRatio: thumbAspectRatio }}
      type="button"
    >
      {previewMarkup ? (
        <span
          aria-hidden
          className="block size-full [&_svg]:block [&_svg]:size-full"
          dangerouslySetInnerHTML={{ __html: previewMarkup }}
        />
      ) : (
        <span className="flex size-full items-center justify-center text-xs text-muted-foreground">{label}</span>
      )}
    </button>
  );
};
