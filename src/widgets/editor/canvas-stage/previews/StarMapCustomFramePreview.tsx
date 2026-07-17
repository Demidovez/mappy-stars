"use client";

import { type CSSProperties, useEffect, useMemo, useState } from "react";

import { parseShapeSvgViewBox, stripShapeSvgRoot, tintShapeSvg } from "@/shared/lib/shape-assets/tint-shape-svg";
import {
  expandStarMapCustomFrameLayout,
  starMapCustomFrameTargetBox,
} from "@/shared/lib/star-map-frame/build-star-map-frame-custom-svg";
import {
  applyStarMapCustomFrameParams,
  starMapCustomFrameOverflowFraction,
} from "@/shared/lib/star-map-frame/custom-frame-params";
import { loadStarMapFrameSvg } from "@/shared/lib/star-map-frame/load-star-map-frame-svg";

import type { StarMapShape } from "@/shared/lib/star-map-config";
import type { StarMapCustomFrame } from "@/shared/lib/star-map-frame/catalog";
import type { StarMapFrameConfig } from "@/shared/lib/star-map-frame/frame-config";

type StarMapCustomFramePreviewProps = {
  customFrame: StarMapCustomFrame;
  elementHeight: number;
  elementWidth: number;
  frame: StarMapFrameConfig;
  overlayClassName: string;
  overlayStyle: CSSProperties;
  overlayViewBox: string;
  shape: StarMapShape;
};

/**
 * Renders the artwork as a nested `<svg>` whose geometry lives in React-managed attributes,
 * with the (large, traced) artwork markup injected once via a memoized `dangerouslySetInnerHTML`
 * string. Offset/size edits then only patch attributes — re-tinting the artwork and re-parsing
 * its thousands of path nodes on every spinner tick is what made rapid offset changes lag
 * (mirrors why the export-side `buildStarMapCustomFrameSvg` string builder is not used here).
 */
export const StarMapCustomFramePreview = ({
  customFrame,
  elementHeight,
  elementWidth,
  frame,
  overlayClassName,
  overlayStyle,
  overlayViewBox,
  shape,
}: StarMapCustomFramePreviewProps) => {
  const fileName = customFrame.fileName;
  const [loadedSvg, setLoadedSvg] = useState<null | { fileName: string; svg: null | string }>(null);
  const rawSvg = loadedSvg?.fileName === fileName ? loadedSvg.svg : null;

  useEffect(() => {
    let cancelled = false;

    void loadStarMapFrameSvg(fileName)
      .then((svg) => {
        if (!cancelled) {
          setLoadedSvg({ fileName, svg });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoadedSvg({ fileName, svg: null });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [fileName]);

  // The `{__html}` wrapper lives inside this memo: React 19 rewrites innerHTML whenever the
  // wrapper object identity changes, so a fresh literal per render would re-parse the artwork
  // on every offset tick. `starSize` is included so per-frame param edits rebuild the markup;
  // offset-only edits still only patch the outer nested-svg attributes.
  const artwork = useMemo(() => {
    if (!rawSvg) {
      return null;
    }

    try {
      const tinted = tintShapeSvg(rawSvg, frame.color, 100);
      const withParams = applyStarMapCustomFrameParams(tinted, frame.custom.params);

      return {
        html: { __html: stripShapeSvgRoot(withParams) },
        viewBox: parseShapeSvgViewBox(withParams),
      };
    } catch {
      return null;
    }
  }, [frame.color, frame.custom.params, rawSvg]);

  const baseBox = starMapCustomFrameTargetBox(
    elementWidth,
    elementHeight,
    shape,
    frame.offset,
    customFrame.holeFraction,
  );

  if (!artwork || !baseBox) {
    // No placeholder while the SVG loads: a muted slab would occlude the map under it.
    return null;
  }

  const layout = expandStarMapCustomFrameLayout(
    baseBox,
    artwork.viewBox,
    starMapCustomFrameOverflowFraction(frame.custom.params),
  );

  const opacity = Math.min(1, Math.max(0, frame.opacity / 100));

  return (
    <svg
      aria-hidden
      className={overlayClassName}
      overflow="visible"
      preserveAspectRatio="none"
      style={overlayStyle}
      viewBox={overlayViewBox}
    >
      <svg
        dangerouslySetInnerHTML={artwork.html}
        height={layout.box.height}
        opacity={opacity}
        overflow="visible"
        preserveAspectRatio="xMidYMid meet"
        viewBox={layout.viewBox}
        width={layout.box.width}
        x={layout.box.x}
        y={layout.box.y}
      />
    </svg>
  );
};
