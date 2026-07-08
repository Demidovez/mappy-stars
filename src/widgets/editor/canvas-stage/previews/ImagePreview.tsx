import { ImageIcon } from "lucide-react";
import Image from "next/image";
import { type CSSProperties, useCallback } from "react";

import { type ImageElement } from "@/entities/project";
import { DEFAULT_IMAGE_ELEMENT_SRC } from "@/shared/lib/default-image-element";
import {
  posterBackgroundCssObjectPosition,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";

import { useUserImageObjectUrl } from "../hooks/useUserImageObjectUrl";

export const ImagePreview = ({ element, isAuthenticated }: { element: ImageElement; isAuthenticated: boolean }) => {
  const id = element.config.userImageId.trim();

  const objectFit: PosterBackgroundObjectFit =
    element.config.objectFit === "contain" || element.config.objectFit === "fill" ? element.config.objectFit : "cover";

  const objectPosition: PosterBackgroundObjectPosition = element.config.objectPosition;
  const cssObjectPosition = posterBackgroundCssObjectPosition(objectPosition);
  const cssObjectFit: CSSProperties["objectFit"] = objectFit === "fill" ? "fill" : objectFit;
  const userImageUrl = useUserImageObjectUrl(id, isAuthenticated);
  const displaySrc = userImageUrl ?? (!id ? DEFAULT_IMAGE_ELEMENT_SRC : null);

  const handleDragStart = useCallback((e: React.DragEvent<HTMLImageElement>) => {
    e.preventDefault();
  }, []);

  if (!displaySrc) {
    return (
      <div aria-label={element.name} className="flex size-full items-center justify-center bg-muted/30" role="img">
        <ImageIcon aria-hidden className="size-10 shrink-0 text-muted-foreground/50" />
      </div>
    );
  }

  return (
    <div className="relative size-full select-none overflow-hidden">
      <Image
        alt=""
        className="pointer-events-none max-h-none max-w-none select-none"
        draggable={false}
        fill
        loading={!id ? "eager" : undefined}
        onDragStart={handleDragStart}
        sizes="512px"
        src={displaySrc}
        style={{
          objectFit: cssObjectFit,
          objectPosition: cssObjectPosition,
        }}
        unoptimized
      />
    </div>
  );
};
