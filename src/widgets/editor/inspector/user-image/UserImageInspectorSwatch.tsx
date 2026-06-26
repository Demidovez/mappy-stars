"use client";

import { ImageIcon, Loader2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { fetchUserImageBlob } from "@/shared/api";
import { cn } from "@/shared/lib/utils";

/** Swatch-sized preview (same footprint as {@link ColorInput} trigger). */
type UserImageInspectorSwatchProps = {
  canFetch: boolean;
  openGalleryAriaLabel: string;
  userImageId: null | string;
  /** True when an image is assigned but hidden on the canvas. */
  dimmed?: boolean;
  onOpenGallery: () => void;
};

export const UserImageInspectorSwatch = ({
  userImageId,
  canFetch,
  onOpenGallery,
  openGalleryAriaLabel,
  dimmed,
}: UserImageInspectorSwatchProps) => {
  const id = userImageId?.trim() ?? "";
  const [previewUrl, setPreviewUrl] = useState<null | string>(null);
  const [loading, setLoading] = useState(false);
  const blobUrlRef = useRef<null | string>(null);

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

    const loadPreview = async () => {
      queueMicrotask(() => {
        if (!cancelled) {
          setLoading(true);
        }
      });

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
    "relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-input shadow-xs";

  const skipPreviewFetch = !canFetch || !id;

  let inner;

  if (skipPreviewFetch) {
    inner = <ImageIcon aria-hidden className="size-4 text-muted-foreground" />;
  } else if (loading && !previewUrl) {
    inner = (
      <Loader2Icon aria-hidden className="size-4 animate-spin text-muted-foreground motion-reduce:animate-none" />
    );
  } else if (!previewUrl) {
    inner = <ImageIcon aria-hidden className="size-4 text-muted-foreground" />;
  } else {
    inner = (
      // eslint-disable-next-line @next/next/no-img-element -- object/data URL from an authorized fetch; next/image can't optimize it
      <img alt="" className="absolute inset-0 size-full object-cover" src={previewUrl} />
    );
  }

  if (!canFetch) {
    return (
      <div aria-hidden className={cn(swatchClass, "bg-muted/30", dimmed && "opacity-50")}>
        {inner}
      </div>
    );
  }

  return (
    <button
      aria-label={openGalleryAriaLabel}
      className={cn(
        swatchClass,
        "cursor-pointer bg-muted/30 outline-none transition-opacity",
        dimmed && "opacity-50",
        "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
      )}
      onClick={onOpenGallery}
      type="button"
    >
      {inner}
    </button>
  );
};
