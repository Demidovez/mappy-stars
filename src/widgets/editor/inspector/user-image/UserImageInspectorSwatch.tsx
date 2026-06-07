"use client";

import { Loader2Icon, ImageIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { fetchUserImageBlob } from "@/shared/api";
import { cn } from "@/shared/lib/utils";

/** Swatch-sized preview (same footprint as {@link ColorInput} trigger). */
type UserImageInspectorSwatchProps = {
  userImageId: string | null;
  canFetch: boolean;
  onOpenGallery: () => void;
  openGalleryAriaLabel: string;
  /** True when an image is assigned but hidden on the canvas. */
  dimmed?: boolean;
};

export function UserImageInspectorSwatch({
  userImageId,
  canFetch,
  onOpenGallery,
  openGalleryAriaLabel,
  dimmed,
}: UserImageInspectorSwatchProps) {
  const id = userImageId?.trim() ?? "";
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!canFetch || !id) {
      queueMicrotask(() => {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }

        setPreviewUrl(null);
        setLoading(false);
      });

      return;
    }

    let cancelled = false;

    setLoading(true);

    const loadPreview = async () => {
      try {
        const blob = await fetchUserImageBlob(id);

        if (cancelled) {
          return;
        }

        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }

        const objectUrl = URL.createObjectURL(blob);

        blobUrlRef.current = objectUrl;
        setPreviewUrl(objectUrl);
      } catch {
        if (!cancelled) {
          if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
          }

          setPreviewUrl(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadPreview();

    return () => {
      cancelled = true;

      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [canFetch, id]);

  const swatchClass =
    "relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md border border-input shadow-xs";

  const skipPreviewFetch = !canFetch || !id;

  let inner;

  if (skipPreviewFetch) {
    inner = <ImageIcon className="size-4 text-muted-foreground" aria-hidden />;
  } else if (loading && !previewUrl) {
    inner = (
      <Loader2Icon className="size-4 animate-spin text-muted-foreground motion-reduce:animate-none" aria-hidden />
    );
  } else if (!previewUrl) {
    inner = <ImageIcon className="size-4 text-muted-foreground" aria-hidden />;
  } else {
    inner = (
      // eslint-disable-next-line @next/next/no-img-element -- object/data URL from an authorized fetch; next/image can't optimize it
      <img alt="" src={previewUrl} className="absolute inset-0 size-full object-cover" />
    );
  }

  if (!canFetch) {
    return (
      <div className={cn(swatchClass, "bg-muted/30", dimmed && "opacity-50")} aria-hidden>
        {inner}
      </div>
    );
  }

  return (
    <button
      type="button"
      className={cn(
        swatchClass,
        "cursor-pointer bg-muted/30 outline-none transition-opacity",
        dimmed && "opacity-50",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
      aria-label={openGalleryAriaLabel}
      onClick={onOpenGallery}
    >
      {inner}
    </button>
  );
}
