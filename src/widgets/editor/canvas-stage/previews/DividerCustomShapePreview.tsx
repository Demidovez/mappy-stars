"use client";

import { useEffect, useState } from "react";

import { type DividerElement } from "@/entities/project";
import { dividerBuiltinShapePublicPath, findDividerBuiltinShape } from "@/shared/lib/divider-shapes/catalog";
import { coerceDividerCustomShape, dividerCustomShapeSourceKey } from "@/shared/lib/divider-shapes/custom-shape";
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
  const customShape = coerceDividerCustomShape(element.config.customShape);
  const customShapeSourceKey = dividerCustomShapeSourceKey(customShape);
  const userImageId = customShape.kind === "user" ? customShape.userImageId : "";
  const userImageUrl = useUserImageObjectUrl(userImageId, isAuthenticated);
  const [markup, setMarkup] = useState<null | string>(null);

  useEffect(() => {
    let cancelled = false;

    const loadSvg = async (): Promise<null | string> => {
      if (customShape.kind === "builtin") {
        const shape = findDividerBuiltinShape(customShape.builtinId);

        if (!shape) {
          return null;
        }

        const response = await fetch(dividerBuiltinShapePublicPath(shape.fileName));

        if (!response.ok) {
          return null;
        }

        return response.text();
      }

      if (!userImageUrl) {
        return null;
      }

      const response = await fetch(userImageUrl);

      if (!response.ok) {
        return null;
      }

      return response.text();
    };

    void loadSvg()
      .then((svg) => {
        if (cancelled || !svg) {
          return;
        }

        const tinted = tintDividerShapeSvg(svg, color, opacity);

        setMarkup(scaleTintedDividerShapeSvg(tinted, w, h, 0, 0, { useRelativeSize: true }));
      })
      .catch(() => {
        if (!cancelled) {
          setMarkup(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [color, customShapeSourceKey, h, opacity, userImageUrl, w]);

  if (!markup) {
    return <div aria-label={element.name} className="size-full bg-muted/20" role="img" />;
  }

  return (
    <span
      aria-label={element.name}
      className="block size-full [&_svg]:block [&_svg]:size-full"
      dangerouslySetInnerHTML={{ __html: markup }}
      role="img"
    />
  );
};

export function shouldRenderDividerCustomShape(element: DividerElement): boolean {
  return coerceDividerType(element.config.type) === "custom-shape";
}
