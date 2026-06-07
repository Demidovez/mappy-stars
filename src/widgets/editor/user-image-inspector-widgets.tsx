"use client";

import { Loader2Icon, Trash2, ImageIcon } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { fetchUserImageBlob, listUserImages } from "@/shared/api";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui";

import type { UserImageSummary } from "@/shared/api/types";

const USER_IMAGE_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

function extensionFromUserImageMime(mimeType: string): string {
  const key = mimeType.toLowerCase();

  if (USER_IMAGE_MIME_TO_EXT[key]) {
    return USER_IMAGE_MIME_TO_EXT[key];
  }

  const sub = mimeType.includes("/") ? mimeType.split("/").pop() : null;

  if (sub === "jpeg") {
    return "jpg";
  }

  return sub && /^[a-z0-9]{2,8}$/i.test(sub) ? sub.toLowerCase() : "jpg";
}

/** `displayName` is a basename; append extension from `mimeType` (aligned with gallery). */
export function userImageFileNameWithExt(
  displayName: string | undefined,
  mimeType: string | undefined,
  fallbackBase: string,
): string {
  const ext = extensionFromUserImageMime(
    mimeType && mimeType.length > 0 ? mimeType : "image/jpeg",
  );

  const raw = (displayName?.trim() || fallbackBase).replace(
    /\.(jpe?g|png|gif|webp)$/i,
    "",
  );

  return `${raw}.${ext}`;
}

function userImageDisplayFileLabelFromSummary(
  found: UserImageSummary | undefined,
  fallbackBase: string,
): string {
  return userImageFileNameWithExt(
    found?.displayName,
    found?.mimeType,
    fallbackBase,
  );
}

const MIDDLE_ELLIPSIS = "...";

/**
 * Keeps start of basename and end (before extension) + full extension, e.g.
 * `VeryLongName...23.jpg`.
 */
function middleEllipsisFileName(full: string, maxChars: number): string {
  if (maxChars < 8 || full.length <= maxChars) {
    return full;
  }

  const lastDot = full.lastIndexOf(".");
  const extPart = lastDot >= 0 ? full.slice(lastDot) : "";
  const base = lastDot >= 0 ? full.slice(0, lastDot) : full;
  const maxBaseChars = maxChars - extPart.length - MIDDLE_ELLIPSIS.length;

  if (maxBaseChars < 2) {
    return `${full.slice(0, Math.max(1, maxChars - MIDDLE_ELLIPSIS.length))}${MIDDLE_ELLIPSIS}`;
  }

  if (base.length <= maxBaseChars) {
    return `${base}${extPart}`;
  }

  const tailLen = Math.max(1, Math.floor(maxBaseChars / 2));

  let headLen = maxBaseChars - tailLen;

  if (headLen < 1) {
    headLen = 1;
  }

  if (headLen + tailLen >= base.length) {
    return `${base.slice(0, headLen)}${MIDDLE_ELLIPSIS}${extPart}`;
  }

  return `${base.slice(0, headLen)}${MIDDLE_ELLIPSIS}${base.slice(-tailLen)}${extPart}`;
}

/** Swatch-sized preview (same footprint as {@link ColorInput} trigger). */
export function UserImageInspectorSwatch({
  userImageId,
  canFetch,
  onOpenGallery,
  openGalleryAriaLabel,
  dimmed,
}: {
  userImageId: string | null;
  canFetch: boolean;
  onOpenGallery: () => void;
  openGalleryAriaLabel: string;
  /** True when an image is assigned but hidden on the canvas. */
  dimmed?: boolean;
}) {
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

    void (async () => {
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
    })();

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

  const inner =
    !canFetch || !id ? (
      <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
    ) : loading && !previewUrl ? (
      <Loader2Icon
        className="size-4 animate-spin text-muted-foreground motion-reduce:animate-none"
        aria-hidden
      />
    ) : !previewUrl ? (
      <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element -- object/data URL from an authorized fetch; next/image can't optimize it
      <img
        alt=""
        src={previewUrl}
        className="absolute inset-0 size-full object-cover"
      />
    );

  if (!canFetch) {
    return (
      <div
        className={cn(swatchClass, "bg-muted/30", dimmed && "opacity-50")}
        aria-hidden
      >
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

export function UserImageInspectorNameBar({
  imageId,
  canFetch,
  onRemove,
  loadingLabelKey,
  removeAriaKey,
  fallbackNameKey,
  t,
}: {
  imageId: string;
  canFetch: boolean;
  onRemove: () => void;
  loadingLabelKey: string;
  removeAriaKey: string;
  fallbackNameKey: string;
  t: (key: string) => string;
}) {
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
      setFileLabel(
        userImageFileNameWithExt(undefined, undefined, fallbackBase),
      );
      setLoading(false);

      return;
    }

    let cancelled = false;

    setLoading(true);

    void (async () => {
      try {
        const list = await listUserImages();

        if (cancelled) {
          return;
        }

        const found = list.find((item) => item.id === trimmedId);

        setFileLabel(userImageDisplayFileLabelFromSummary(found, fallbackBase));
      } catch {
        if (!cancelled) {
          setFileLabel(
            userImageFileNameWithExt(undefined, undefined, fallbackBase),
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canFetch, fallbackBase, trimmedId]);

  const fullLabel =
    fileLabel ?? userImageFileNameWithExt(undefined, undefined, fallbackBase);

  const displayLabel =
    loading || fileLabel == null
      ? null
      : middleEllipsisFileName(fullLabel, charBudget);

  return (
    <div
      ref={rowRef}
      className="flex min-h-9 min-w-0 flex-1 items-center gap-1"
    >
      <span
        className="min-w-0 flex-1 truncate whitespace-nowrap text-sm leading-tight text-foreground"
        title={fullLabel}
      >
        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Loader2Icon
              className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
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

export function InspectorImageFieldRow({
  label,
  labelEnd,
  children,
}: {
  label: string;
  children: ReactNode;
  labelEnd?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-6 items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted-foreground">
          {label}
        </span>
        {labelEnd != null ? (
          <div className="flex shrink-0 items-center">{labelEnd}</div>
        ) : null}
      </div>
      {children}
    </div>
  );
}
