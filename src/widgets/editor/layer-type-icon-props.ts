import type { ComponentType } from "react";

export type LayerTypeIconProps = {
  "aria-hidden"?: boolean;
  className?: string;
  selected?: boolean;
  strokeWidth?: number;
};

export type LayerTypeIcon = ComponentType<LayerTypeIconProps>;
