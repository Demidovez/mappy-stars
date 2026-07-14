"use client";

import SimpleBar from "simplebar-react";

import { cn } from "@/shared/lib/utils";

import "./simplebar-scroll.css";

import type { ComponentProps, ReactNode } from "react";

type SimpleBarScrollProps = {
  children: ReactNode;
  autoHide?: boolean;
  className?: string;
  scrollableNodeProps?: ComponentProps<typeof SimpleBar>["scrollableNodeProps"];
};

export const SimpleBarScroll = ({
  autoHide = false,
  children,
  className,
  scrollableNodeProps,
}: SimpleBarScrollProps) => {
  return (
    <SimpleBar
      autoHide={autoHide}
      className={cn("editor-simplebar min-h-0 min-w-0", className)}
      scrollableNodeProps={scrollableNodeProps}
    >
      {children}
    </SimpleBar>
  );
};
