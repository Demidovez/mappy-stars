import { cn } from "@/shared/lib/utils";

type WorkspaceRailLogoProps = {
  className?: string;
};

export const WorkspaceRailLogo = ({ className }: WorkspaceRailLogoProps) => (
  <span
    aria-hidden
    className={cn(
      "inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f9e6d0] font-heading-latin text-[#00373e]",
      className,
    )}
    lang="en"
  >
    <span className="translate-y-px text-[21px] leading-none">M</span>
  </span>
);
