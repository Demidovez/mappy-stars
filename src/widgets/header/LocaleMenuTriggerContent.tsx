import { ChevronDown, Globe } from "lucide-react";

import { cn } from "@/shared/lib/utils";

export type LocaleMenuVariant = "default" | "footer" | "icon";

type LocaleMenuTriggerContentProps = {
  open: boolean;
  selectedLabel: string;
  variant: LocaleMenuVariant;
};

export const LocaleMenuTriggerContent = ({ open, selectedLabel, variant }: LocaleMenuTriggerContentProps) => {
  if (variant === "icon") {
    return <Globe aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />;
  }

  if (variant === "footer") {
    return (
      <>
        <Globe aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
        <span>{selectedLabel}</span>
      </>
    );
  }

  return (
    <>
      <span>{selectedLabel}</span>
      <ChevronDown
        aria-hidden
        className={cn("size-4 shrink-0 text-[#00373e]/55 transition-transform duration-200", open && "-rotate-180")}
        strokeWidth={1.75}
      />
    </>
  );
};
