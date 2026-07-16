import { Ban, SquareDashed } from "lucide-react";

import { type StarMapFrameType } from "@/shared/lib/star-map-frame/frame-config";

import { CustomTypePaletteIcon } from "./CustomTypePaletteIcon";
import { FrameStrokeIcon } from "./FrameStrokeIcon";
import { SquareDottedIcon } from "./SquareDottedIcon";
import { STROKE_STYLE_ICON_CLASS } from "./stroke-style-icon-constants";

export const StarMapFrameTypeIcon = ({ type }: { type: StarMapFrameType }) => {
  switch (type) {
    case "none":
      // Ban's circular glyph fills its viewBox edge-to-edge, so at size-5 it reads larger
      // than the square frame icons — rendered one step smaller with margin to stay aligned.
      return <Ban aria-hidden className="m-0.5 size-4 shrink-0 text-foreground" />;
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
    case "custom":
      return <CustomTypePaletteIcon />;
  }
};
