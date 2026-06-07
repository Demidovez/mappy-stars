type AccentButtonProps = {
  bg: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
};

export const AccentButton = ({ children, bg, className = "", onClick }: AccentButtonProps) => {
  return (
    <button
      className={`relative inline-flex h-[54px] min-w-[120px] cursor-pointer items-center justify-center rounded-[100px] px-10 text-[20px] font-semibold tracking-[0.5px] text-white transition-[filter] duration-200 ease-out hover:brightness-[0.97] ${className}`}
      onClick={onClick}
      style={{ backgroundColor: bg }}
      type="button"
    >
      {children}
    </button>
  );
};
