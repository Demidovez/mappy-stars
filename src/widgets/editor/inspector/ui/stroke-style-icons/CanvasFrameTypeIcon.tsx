import { SquareDashed } from "lucide-react";

import { type CanvasFrameType } from "@/shared/lib/canvas-frame-type";

import { CustomTypePaletteIcon } from "./CustomTypePaletteIcon";
import { FrameStrokeIcon } from "./FrameStrokeIcon";
import { SquareDottedIcon } from "./SquareDottedIcon";
import { STROKE_STYLE_ICON_CLASS } from "./stroke-style-icon-constants";

function canvasFrameStrokeIcon(kind: Exclude<CanvasFrameType, "nine-slice">) {
  switch (kind) {
    case "solid":
      return <FrameStrokeIcon />;
    case "dashed":
      return <SquareDashed aria-hidden className={STROKE_STYLE_ICON_CLASS} />;
    case "dotted":
      return <SquareDottedIcon />;
    case "double":
      return (
        <svg aria-hidden className={STROKE_STYLE_ICON_CLASS} viewBox="0 0 24 24">
          <rect fill="none" height="14" stroke="currentColor" strokeWidth="1.5" width="14" x="5" y="5" />
          <rect fill="none" height="10" stroke="currentColor" strokeWidth="1.5" width="10" x="7" y="7" />
        </svg>
      );
  }
}

export const CanvasFrameTypeIcon = ({ type }: { type: CanvasFrameType }) => {
  if (type === "nine-slice") {
    return <CustomTypePaletteIcon />;
  }

  return canvasFrameStrokeIcon(type);
};
