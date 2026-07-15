import { type DividerType } from "@/shared/lib/divider-type";

import { CustomTypePaletteIcon } from "./CustomTypePaletteIcon";
import { LineStrokeIcon } from "./LineStrokeIcon";

type StrokeStyleIconKind = "dash-dot" | "dashed" | "dotted" | "double" | "solid" | "solid-square";

function strokeStyleTypeIcon(kind: StrokeStyleIconKind) {
  switch (kind) {
    case "solid":
      return <LineStrokeIcon />;
    case "solid-square":
      return <LineStrokeIcon strokeLinecap="butt" />;
    case "dashed":
      return <LineStrokeIcon strokeDasharray="4 3" strokeLinecap="butt" />;
    case "dotted":
      return <LineStrokeIcon strokeDasharray="1 3" strokeLinecap="round" />;
    case "dash-dot":
      return <LineStrokeIcon strokeDasharray="5 3 1 3" strokeLinecap="round" />;
    case "double":
      return <LineStrokeIcon secondLine={{ y1: 16, y2: 16 }} y1={8} y2={8} />;
  }
}

export const DividerTypeIcon = ({ type }: { type: DividerType }) => {
  if (type === "custom-shape") {
    return <CustomTypePaletteIcon />;
  }

  return strokeStyleTypeIcon(type);
};
