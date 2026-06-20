type NavLinkProps = {
  children: React.ReactNode;
  href: string;
  umamiPlacement?: string;
  umamiTarget?: string;
};

export const NavLink = ({ href, children, umamiPlacement = "header", umamiTarget }: NavLinkProps) => {
  const target = umamiTarget ?? href.replace(/^#/, "");

  return (
    <a
      className="pointer-events-auto cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]"
      data-umami-event="nav_click"
      data-umami-event-placement={umamiPlacement}
      data-umami-event-target={target}
      href={href}
    >
      {children}
    </a>
  );
};
