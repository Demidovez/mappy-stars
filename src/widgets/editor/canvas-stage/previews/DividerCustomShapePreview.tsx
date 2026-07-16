"use client";

import { useEffect, useMemo, useState } from "react";

import { type DividerElement } from "@/entities/project";
import { coerceDividerCustomShape } from "@/shared/lib/divider-shapes/custom-shape";
import { loadDividerShapeSvg } from "@/shared/lib/divider-shapes/load-divider-shape-svg";
import { scaleTintedDividerShapeSvg, tintDividerShapeSvg } from "@/shared/lib/divider-shapes/tint-shape-svg";
import { coerceDividerType } from "@/shared/lib/divider-type";

import { useUserImageObjectUrl } from "../hooks/useUserImageObjectUrl";

type DividerCustomShapePreviewProps = {
  element: DividerElement;
  isAuthenticated: boolean;
};

export const DividerCustomShapePreview = ({ element, isAuthenticated }: DividerCustomShapePreviewProps) => {
  const w = Math.max(1, element.width);
  const h = Math.max(1, element.height);
  const color = element.config.color;
  const opacity = element.config.opacity;
  const customShape = useMemo(() => coerceDividerCustomShape(element.config.customShape), [element.config.customShape]);
  const userImageId = customShape.kind === "user" ? customShape.userImageId : "";
  const userImageUrl = useUserImageObjectUrl(userImageId, isAuthenticated);
  const [rawSvg, setRawSvg] = useState<null | string>(null);

  useEffect(() => {
    let cancelled = false;

    if (customShape.kind === "user" && !userImageUrl) {
      return;
    }

    void loadDividerShapeSvg(customShape, userImageUrl)
      .then((svg) => {
        if (!cancelled) {
          setRawSvg(svg);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRawSvg(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [customShape, userImageUrl]);

  // Wrapper object memoized alongside the markup: React 19 rewrites innerHTML whenever the
  // `{__html}` object identity changes (even for an identical string), which would re-parse
  // the shape on every unrelated editor state update.
  const html = useMemo(() => {
    if (!rawSvg) {
      return null;
    }

    const tinted = tintDividerShapeSvg(rawSvg, color, opacity);

    return { __html: scaleTintedDividerShapeSvg(tinted, w, h, 0, 0, { useRelativeSize: true }) };
  }, [color, h, opacity, rawSvg, w]);

  if (!html) {
    return <div aria-label={element.name} className="size-full bg-muted/20" role="img" />;
  }

  return (
    <span
      aria-label={element.name}
      className="block size-full [&_svg]:block [&_svg]:size-full"
      dangerouslySetInnerHTML={html}
      role="img"
    />
  );
};

export function shouldRenderDividerCustomShape(element: DividerElement): boolean {
  return coerceDividerType(element.config.type) === "custom-shape";
}
