"use client";

import { cn } from "@/shared/lib/utils";
import { SimpleBarScroll } from "@/shared/ui/SimpleBarScroll";

import type { ComponentProps, ReactNode } from "react";
import type SimpleBar from "simplebar-react";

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
    <SimpleBarScroll
      autoHide={fill === "flex-fill"}
      className={cn(fill === "constrained" ? "h-full max-h-full" : "h-0 flex-1", className)}
      scrollableNodeProps={scrollableNodeProps}
    >
      {children}
    </SimpleBarScroll>
  );
};
