type AccentButtonProps = {
  bg: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: () => void;
};

export const AccentButton = ({ children, bg, className = "", disabled = false, onClick }: AccentButtonProps) => {
  return (
    <button
      className={`relative inline-flex h-[54px] min-w-[220px] cursor-pointer items-center justify-center gap-2 rounded-[100px] px-8 text-[20px] font-semibold tracking-[0.5px] text-white transition-[filter] duration-200 ease-out hover:brightness-[0.97] disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      disabled={disabled}
      onClick={onClick}
      style={{ backgroundColor: bg }}
      type="button"
    >
      {children}
    </button>
  );
};
