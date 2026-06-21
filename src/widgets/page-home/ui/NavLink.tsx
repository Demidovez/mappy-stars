"use client";

import { type MouseEvent, useCallback } from "react";

import { scrollToPageHash } from "@/shared/lib/scroll-to-page-hash";
import { cn } from "@/shared/lib/utils";

type NavLinkProps = {
  children: React.ReactNode;
  href: string;
  umamiPlacement?: string;
  umamiTarget?: string;
  variant?: "footer" | "header";
};

const navLinkClassByVariant = {
  footer: "whitespace-nowrap hover:underline",
  header:
    "pointer-events-auto cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]",
} as const;

function handleHashNavClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
  if (scrollToPageHash(href)) {
    event.preventDefault();
  }
}

export const NavLink = ({
  href,
  children,
  umamiPlacement = "header",
  umamiTarget,
  variant = "header",
}: NavLinkProps) => {
  const target = umamiTarget ?? href.replace(/^#/, "");

  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      handleHashNavClick(event, href);
    },
    [href],
  );

  return (
    <a
      className={cn(navLinkClassByVariant[variant])}
      data-umami-event="nav_click"
      data-umami-event-placement={umamiPlacement}
      data-umami-event-target={target}
      href={href}
      onClick={handleClick}
    >
      {children}
    </a>
  );
};
