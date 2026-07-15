"use client";

import * as React from "react";

const MOBILE_NAV_LINK_CLASS =
  "block cursor-pointer border-b-2 border-transparent py-3.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]";

type MobileNavLinkProps = {
  children: React.ReactNode;
  href: string;
  umamiTarget: string;
  onNavigate: (event: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
};

export const MobileNavLink = ({ children, href, onNavigate, umamiTarget }: MobileNavLinkProps) => {
  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      onNavigate(event, href);
    },
    [href, onNavigate],
  );

  return (
    <a
      className={MOBILE_NAV_LINK_CLASS}
      data-umami-event="nav_click"
      data-umami-event-placement="mobile"
      data-umami-event-target={umamiTarget}
      href={href}
      onClick={handleClick}
    >
      {children}
    </a>
  );
};
