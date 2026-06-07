export const NavLink = ({ href, children }: { children: React.ReactNode; href: string }) => {
  return (
    <a
      className="cursor-pointer border-b-2 border-transparent pb-0.5 text-[18px] font-normal tracking-[0.5px] text-[#00373e] transition-colors duration-200 ease-out hover:border-[#00373e] focus-visible:outline-none focus-visible:border-[#00373e]"
      href={href}
    >
      {children}
    </a>
  );
};
