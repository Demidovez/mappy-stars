import { type CSSProperties } from "react";

import {
  posterBackgroundCssObjectPosition,
  type PosterBackgroundObjectFit,
  type PosterBackgroundObjectPosition,
} from "@/shared/lib/poster-background";

import { useUserImageObjectUrl } from "../hooks/useUserImageObjectUrl";

export const PosterCanvasBackground = ({
  userImageId,
  objectFit,
  objectPosition,
  isAuthenticated,
}: {
  isAuthenticated: boolean;
  objectFit: PosterBackgroundObjectFit;
  objectPosition: PosterBackgroundObjectPosition;
  userImageId: null | string;
}) => {
  const id = userImageId?.trim() ?? "";
  const cssObjectPosition = posterBackgroundCssObjectPosition(objectPosition);
  const cssObjectFit: CSSProperties["objectFit"] = objectFit === "fill" ? "fill" : objectFit;
  const url = useUserImageObjectUrl(id, isAuthenticated);

  if (!url) {
    return null;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- object/data URL from an authorized fetch; next/image can't optimize it
    <img
      alt=""
      className="pointer-events-none absolute inset-0 z-0 size-full max-h-none max-w-none select-none"
      src={url}
      style={{
        objectFit: cssObjectFit,
        objectPosition: cssObjectPosition,
      }}
    />
  );
};
