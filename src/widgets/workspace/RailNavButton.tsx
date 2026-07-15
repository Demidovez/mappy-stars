"use client";

import { type ComponentProps, type ReactNode } from "react";

import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@/shared/ui";

const RAIL_TOOLTIP_DELAY_MS = 1000;

type RailNavButtonProps = {
  ariaLabel: string;
  children: ReactNode;
  showIconOnly: boolean;
  tooltip: string;
} & Omit<ComponentProps<typeof Button>, "aria-label" | "children">;

export const RailNavButton = ({ ariaLabel, children, showIconOnly, tooltip, ...buttonProps }: RailNavButtonProps) => {
  const button = (
    <Button aria-label={ariaLabel} type="button" variant="ghost" {...buttonProps}>
      {children}
    </Button>
  );

  if (!showIconOnly) {
    return button;
  }

  return (
    <Tooltip delayDuration={RAIL_TOOLTIP_DELAY_MS}>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">{tooltip}</TooltipContent>
    </Tooltip>
  );
};

export { RAIL_TOOLTIP_DELAY_MS };
