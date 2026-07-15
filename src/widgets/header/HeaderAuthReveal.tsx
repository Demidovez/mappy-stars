import { cn } from "@/shared/lib/utils";

import type { ReactNode } from "react";

type HeaderAuthRevealProps = {
  children: ReactNode;
  variant: "default" | "icon";
};

export const HeaderAuthReveal = ({ children, variant }: HeaderAuthRevealProps) => (
  <div
    className={cn(
      "inline-flex shrink-0 animate-in fade-in-0 zoom-in-95 duration-300 ease-out motion-reduce:animate-none",
      variant === "icon" && "origin-center",
    )}
  >
    {children}
  </div>
);
