"use client";

import SimpleBar from "simplebar-react";

import { cn } from "@/shared/lib/utils";

import type { ComponentProps, ReactNode } from "react";

type EditorSimpleBarScrollProps = {
  children: ReactNode;
  className?: string;
  /**
   * flex-fill — grow inside a flex column (inspector).
   * constrained — fill a capped grid/flex row (layers list).
   */
  fill?: "constrained" | "flex-fill";
  scrollableNodeProps?: ComponentProps<typeof SimpleBar>["scrollableNodeProps"];
};

export const EditorSimpleBarScroll = ({
  children,
  className,
  fill = "flex-fill",
  scrollableNodeProps,
}: EditorSimpleBarScrollProps) => {
  return (
    <SimpleBar
      autoHide={fill === "flex-fill"}
      className={cn(
        "editor-simplebar min-h-0 min-w-0",
        fill === "constrained" ? "h-full max-h-full" : "h-0 flex-1",
        className,
      )}
      scrollableNodeProps={scrollableNodeProps}
    >
      {children}
    </SimpleBar>
  );
};
